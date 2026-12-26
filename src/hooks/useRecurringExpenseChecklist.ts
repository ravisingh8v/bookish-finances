import { useAuth } from "@/hooks/useAuth";
import { useOfflineSync } from "@/hooks/useOfflineSync";
import { supabase } from "@/integrations/supabase/client";
import type { Tables, TablesUpdate } from "@/integrations/supabase/types";
import { fetchAllRows } from "@/lib/fetchAllRows";
import {
  checklistMonthEntry,
  checklistSeriesSnapshot,
  groupOneTimeEntries,
  nextChecklistSortOrder,
  shiftChecklistMonth,
  splitChecklistMonth,
  type ChecklistMonthEntry,
  type ChecklistSeries,
} from "@/lib/recurringChecklist";
import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { useEffect, useMemo } from "react";
import { toast } from "sonner";

const ENTRIES = "recurring_expense_checklist_month_entries";
const SERIES = "recurring_expense_checklist_series";
const ROOT_KEY = "recurring-expense-checklist";
const HISTORY_MONTHS = 12;
const BOOK_PAGE_SIZE = 30;

export type ChecklistItem = ChecklistMonthEntry;
export type ChecklistSourceExpense = Pick<
  Tables<"expenses">,
  "id" | "title" | "amount" | "notes" | "date"
>;
export type ChecklistDraft = {
  title: string;
  amount: number | null;
  notes: string | null;
};
export type ChecklistLoadSelection = {
  series: ChecklistSeries[];
  removedRepeats: ChecklistItem[];
  copies: ChecklistItem[];
};

type MonthData = { series: ChecklistSeries[]; entries: ChecklistItem[] };

const reportError = (error: Error) => toast.error(error.message);

export function useRecurringExpenseChecklist(monthStart: string) {
  const { user } = useAuth();
  const { isOnline } = useOfflineSync();
  const queryClient = useQueryClient();
  const userId = user?.id;
  const monthQueryKey = [ROOT_KEY, userId, monthStart];

  // Read only: opening a month must never add anything to it.
  const monthQuery = useQuery({
    queryKey: monthQueryKey,
    enabled: !!userId && isOnline,
    queryFn: async (): Promise<MonthData> => {
      const [series, entries] = await Promise.all([
        supabase
          .from(SERIES)
          .select("*")
          .eq("user_id", userId!)
          .lte("start_month", monthStart)
          .order("sort_order")
          .order("created_at"),
        supabase
          .from(ENTRIES)
          .select("*")
          .eq("user_id", userId!)
          .eq("month_start", monthStart)
          .order("sort_order")
          .order("created_at"),
      ]);
      if (series.error) throw series.error;
      if (entries.error) throw entries.error;
      return { series: series.data, entries: entries.data };
    },
  });

  useEffect(() => {
    if (!userId) return;
    const refresh = () =>
      queryClient.invalidateQueries({ queryKey: [ROOT_KEY, userId] });
    const filter = `user_id=eq.${userId}`;
    const channel = supabase
      .channel(`recurring-checklist-${userId}-${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "*", schema: "public", table: ENTRIES, filter }, refresh)
      .on("postgres_changes", { event: "*", schema: "public", table: SERIES, filter }, refresh)
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [queryClient, userId]);

  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: [ROOT_KEY, userId] });

  const requireUser = () => {
    if (!isOnline) throw new Error("Connect to the internet to update your checklist.");
    if (!userId) throw new Error("Please sign in to manage your checklist.");
    return userId;
  };

  const nextSortOrder = () => nextChecklistSortOrder(monthQuery.data?.entries ?? []);

  /** Create opted-in repeats plus this month's snapshots, or neither. */
  const createRepeats = async (uid: string, drafts: ChecklistDraft[]) => {
    const firstOrder = nextSortOrder();
    const { data: series, error } = await supabase
      .from(SERIES)
      .insert(
        drafts.map((draft, index) => ({
          ...draft,
          user_id: uid,
          sort_order: firstOrder + index,
          start_month: monthStart,
        })),
      )
      .select("*");
    if (error) throw error;

    const { error: entryError } = await supabase
      .from(ENTRIES)
      .insert(series.map((item) => checklistSeriesSnapshot(item, monthStart)));
    if (entryError) {
      await supabase
        .from(SERIES)
        .delete()
        .eq("user_id", uid)
        .in("id", series.map((item) => item.id));
      throw entryError;
    }
  };

  const createOneTime = async (
    uid: string,
    drafts: ChecklistDraft[],
    firstOrder = nextSortOrder(),
  ) => {
    const { error } = await supabase.from(ENTRIES).insert(
      drafts.map((draft, index) =>
        checklistMonthEntry({
          ...draft,
          userId: uid,
          monthStart,
          sortOrder: firstOrder + index,
        }),
      ),
    );
    if (error) throw error;
  };

  const addItems = useMutation({
    mutationFn: async ({ drafts, repeat }: { drafts: ChecklistDraft[]; repeat: boolean }) => {
      const uid = requireUser();
      if (drafts.length === 0) return;
      await (repeat ? createRepeats(uid, drafts) : createOneTime(uid, drafts));
    },
    onSettled: invalidate,
    onError: reportError,
  });

  const updateItem = useMutation({
    /** `forward` starts a repeat, or updates the existing one for later months. */
    mutationFn: async ({ item, draft, forward }: {
      item: ChecklistItem;
      draft: ChecklistDraft;
      forward: boolean;
    }) => {
      const uid = requireUser();
      const values: TablesUpdate<typeof ENTRIES> = { ...draft };
      let createdSeriesId: string | null = null;

      if (forward && item.series_id) {
        const { error } = await supabase
          .from(SERIES)
          .update(draft)
          .eq("id", item.series_id)
          .eq("user_id", uid);
        if (error) throw error;
      } else if (forward) {
        const { data, error } = await supabase
          .from(SERIES)
          .insert({
            ...draft,
            user_id: uid,
            sort_order: item.sort_order,
            start_month: item.month_start,
          })
          .select("id")
          .single();
        if (error) throw error;
        createdSeriesId = data.id;
        values.series_id = data.id;
      }

      const { error } = await supabase
        .from(ENTRIES)
        .update(values)
        .eq("id", item.id)
        .eq("user_id", uid);
      if (error) {
        if (createdSeriesId) {
          await supabase.from(SERIES).delete().eq("id", createdSeriesId).eq("user_id", uid);
        }
        throw error;
      }
    },
    onSettled: invalidate,
    onError: reportError,
  });

  const loadItems = useMutation({
    mutationFn: async ({ series, removedRepeats, copies }: ChecklistLoadSelection) => {
      const uid = requireUser();
      if (series.length > 0) {
        const { error } = await supabase.from(ENTRIES).upsert(
          series.map((item) => checklistSeriesSnapshot(item, monthStart)),
          { onConflict: "series_id,month_start", ignoreDuplicates: true },
        );
        if (error) throw error;
      }
      if (removedRepeats.length > 0) {
        const { error } = await supabase
          .from(ENTRIES)
          .update({ deleted_at: null, completed_at: null })
          .eq("user_id", uid)
          .in("id", removedRepeats.map((entry) => entry.id))
          .not("deleted_at", "is", null);
        if (error) throw error;
      }
      // Last, because it is the only step that is not safe to run twice.
      if (copies.length > 0) {
        await createOneTime(
          uid,
          copies.map(({ title, amount, notes }) => ({ title, amount, notes })),
          Math.max(nextSortOrder(), nextChecklistSortOrder(series)),
        );
      }
    },
    onSettled: invalidate,
    onError: reportError,
  });

  /** Remember "not this month" so the repeat is not offered again here. */
  const skipRepeats = useMutation({
    mutationFn: async (series: ChecklistSeries[]) => {
      requireUser();
      const { error } = await supabase.from(ENTRIES).upsert(
        series.map((item) => ({
          ...checklistSeriesSnapshot(item, monthStart),
          deleted_at: new Date().toISOString(),
        })),
        { onConflict: "series_id,month_start", ignoreDuplicates: true },
      );
      if (error) throw error;
    },
    onSettled: invalidate,
    onError: reportError,
  });

  const setCompleted = useMutation({
    // Same scope: saves run in tap order while the list updates immediately.
    scope: { id: "checklist-completion" },
    mutationKey: [ROOT_KEY, "complete"],
    mutationFn: async ({ item, completed }: { item: ChecklistItem; completed: boolean }) => {
      const uid = requireUser();
      const { error } = await supabase
        .from(ENTRIES)
        .update({ completed_at: completed ? new Date().toISOString() : null })
        .eq("id", item.id)
        .eq("user_id", uid);
      if (error) throw error;
    },
    onMutate: async ({ item, completed }) => {
      const key = [ROOT_KEY, userId, item.month_start];
      await queryClient.cancelQueries({ queryKey: key });
      const setCompletedAt = (completedAt: string | null) =>
        queryClient.setQueryData<MonthData>(key, (old) =>
          old && {
            ...old,
            entries: old.entries.map((entry) =>
              entry.id === item.id ? { ...entry, completed_at: completedAt } : entry,
            ),
          },
        );
      setCompletedAt(completed ? new Date().toISOString() : null);
      return { rollback: () => setCompletedAt(item.completed_at) };
    },
    onError: (error: Error, _input, context) => {
      context?.rollback();
      reportError(error);
    },
    onSettled: (_data, _error, { item }) => {
      // Refetch once after the last of several quick taps.
      if (queryClient.isMutating({ mutationKey: [ROOT_KEY, "complete"] }) === 1) {
        return queryClient.invalidateQueries({
          queryKey: [ROOT_KEY, userId, item.month_start],
        });
      }
    },
  });

  const removeItems = useMutation({
    mutationFn: async (ids: string[]) => {
      const uid = requireUser();
      const { error } = await supabase
        .from(ENTRIES)
        .update({ deleted_at: new Date().toISOString() })
        .eq("user_id", uid)
        .in("id", ids);
      if (error) throw error;
    },
    onSettled: invalidate,
    onError: reportError,
  });

  const undoRemove = useMutation({
    mutationFn: async (ids: string[]) => {
      const uid = requireUser();
      const { error } = await supabase
        .from(ENTRIES)
        .update({ deleted_at: null })
        .eq("user_id", uid)
        .in("id", ids);
      if (error) throw error;
    },
    onSettled: invalidate,
    onError: reportError,
  });

  /**
   * Remove this month's entry and end the repeat. Months already set up keep
   * their entries: the database only unlinks them from the deleted repeat.
   */
  const stopRepeating = useMutation({
    mutationFn: async (item: ChecklistItem) => {
      const uid = requireUser();
      const { error } = await supabase
        .from(ENTRIES)
        .update({ deleted_at: new Date().toISOString() })
        .eq("id", item.id)
        .eq("user_id", uid);
      if (error) throw error;
      const { error: seriesError } = await supabase
        .from(SERIES)
        .delete()
        .eq("id", item.series_id!)
        .eq("user_id", uid);
      if (seriesError) throw seriesError;
    },
    onSettled: invalidate,
    onError: reportError,
  });

  const resetMonth = useMutation({
    mutationFn: async () => {
      const uid = requireUser();
      const { error } = await supabase
        .from(ENTRIES)
        .update({ completed_at: null })
        .eq("user_id", uid)
        .eq("month_start", monthStart)
        .is("deleted_at", null);
      if (error) throw error;
    },
    onSettled: invalidate,
    onError: reportError,
  });

  const month = useMemo(
    () =>
      splitChecklistMonth(
        monthQuery.data?.series ?? [],
        monthQuery.data?.entries ?? [],
        monthStart,
      ),
    [monthQuery.data, monthStart],
  );

  return {
    ...month,
    isLoading: monthQuery.isLoading,
    isError: monthQuery.isError,
    refetch: monthQuery.refetch,
    isOnline,
    addItems: addItems.mutateAsync,
    updateItem: updateItem.mutateAsync,
    loadItems: loadItems.mutateAsync,
    skipRepeats: skipRepeats.mutateAsync,
    setCompleted: setCompleted.mutate,
    removeItems: removeItems.mutateAsync,
    undoRemove: undoRemove.mutate,
    stopRepeating: stopRepeating.mutateAsync,
    resetMonth: resetMonth.mutateAsync,
  };
}

/** One-time entries from the previous year of checklists, grouped by month. */
export function useChecklistHistory(monthStart: string, enabled: boolean) {
  const { user } = useAuth();
  const { isOnline } = useOfflineSync();
  return useQuery({
    queryKey: [ROOT_KEY, user?.id, "history", monthStart],
    enabled: enabled && !!user && isOnline,
    queryFn: async () =>
      groupOneTimeEntries(
        await fetchAllRows((afterId, limit) =>
          supabase
            .from(ENTRIES)
            .select("*", { count: "exact" })
            .eq("user_id", user!.id)
            .lt("month_start", monthStart)
            .gte("month_start", shiftChecklistMonth(monthStart, -HISTORY_MONTHS))
            .is("series_id", null)
            .is("deleted_at", null)
            .gt("id", afterId)
            .order("id")
            .limit(limit),
        ),
      ),
  });
}

/** Payments in a Book, newest first. Income is left out of a payment checklist. */
export function useBookPayments(bookId: string, search: string) {
  const { isOnline } = useOfflineSync();
  return useInfiniteQuery({
    queryKey: ["checklist-book-payments", bookId, search],
    enabled: !!bookId && isOnline,
    initialPageParam: 0,
    queryFn: async ({ pageParam }): Promise<ChecklistSourceExpense[]> => {
      let query = supabase
        .from("expenses")
        .select("id, title, amount, notes, date")
        .eq("book_id", bookId)
        .neq("expense_type", "credit");
      if (search) query = query.ilike("title", `%${search.replace(/[\\%_]/g, "\\$&")}%`);
      const { data, error } = await query
        .order("date", { ascending: false })
        .order("id")
        .range(pageParam, pageParam + BOOK_PAGE_SIZE - 1);
      if (error) throw error;
      return data;
    },
    getNextPageParam: (lastPage, pages) =>
      lastPage.length === BOOK_PAGE_SIZE ? pages.length * BOOK_PAGE_SIZE : undefined,
  });
}
