import { supabase } from "@/integrations/supabase/client";
import type {
  Tables,
  TablesInsert,
  TablesUpdate,
} from "@/integrations/supabase/types";
import { useAuth } from "@/hooks/useAuth";
import { useOfflineSync } from "@/hooks/useOfflineSync";
import {
  checklistMonthEntry,
  checklistMonthScope,
  checklistSeriesSnapshot,
  getMissingChecklistSeriesForMonth,
  type ChecklistMonthEntry,
} from "@/lib/recurringChecklist";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { toast } from "sonner";

export type ChecklistItem = ChecklistMonthEntry;
export type ChecklistSourceExpense = Pick<
  Tables<"expenses">,
  "id" | "title" | "amount" | "notes"
>;

type ChecklistData = { items: ChecklistItem[]; completedIds: string[] };

function assertOnline(isOnline: boolean) {
  if (!isOnline) throw new Error("Connect to the internet to update your checklist.");
}

export function useRecurringExpenseChecklist(monthStart: string) {
  const { user } = useAuth();
  const { isOnline } = useOfflineSync();
  const queryClient = useQueryClient();
  const queryKey = ["recurring-expense-checklist", user?.id, monthStart] as const;

  const checklistQuery = useQuery({
    queryKey,
    enabled: !!user && isOnline,
    queryFn: async () => {
      if (!user) return { items: [] as ChecklistItem[], completedIds: [] as string[] };

      const [seriesResult, existingResult] = await Promise.all([
        supabase
          .from("recurring_expense_checklist_series")
          .select("*")
          .eq("user_id", user.id)
          .lte("start_month", monthStart)
          .order("sort_order"),
        supabase
          .from("recurring_expense_checklist_month_entries")
          .select("series_id")
          .eq("user_id", user.id)
          .eq("month_start", monthStart),
      ]);
      if (seriesResult.error) throw seriesResult.error;
      if (existingResult.error) throw existingResult.error;

      const missingSeries = getMissingChecklistSeriesForMonth(
        seriesResult.data ?? [],
        existingResult.data ?? [],
        monthStart,
      );
      if (missingSeries.length > 0) {
        const { error } = await supabase
          .from("recurring_expense_checklist_month_entries")
          .upsert(
            missingSeries.map((series) => checklistSeriesSnapshot(series, monthStart)),
            { onConflict: "series_id,month_start", ignoreDuplicates: true },
          );
        if (error) throw error;
      }

      const { data: items, error: itemError } = await supabase
        .from("recurring_expense_checklist_month_entries")
        .select("*")
        .eq("user_id", user.id)
        .eq("month_start", monthStart)
        .is("deleted_at", null)
        .order("sort_order")
        .order("created_at");
      if (itemError) throw itemError;
      const monthItems = (items ?? []) as ChecklistItem[];
      return {
        items: monthItems,
        completedIds: monthItems
          .filter((item) => item.completed_at !== null)
          .map((item) => item.id),
      };
    },
  });

  useEffect(() => {
    if (!user) return;
    const channel = supabase
      .channel(`recurring-checklist-${user.id}-${Math.random().toString(36).slice(2)}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "recurring_expense_checklist_month_entries", filter: `user_id=eq.${user.id}` },
        () => queryClient.invalidateQueries({ queryKey: ["recurring-expense-checklist", user.id] }),
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "recurring_expense_checklist_series", filter: `user_id=eq.${user.id}` },
        () => queryClient.invalidateQueries({ queryKey: ["recurring-expense-checklist", user.id] }),
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [queryClient, user]);

  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: ["recurring-expense-checklist", user?.id] });

  const saveItem = useMutation({
    mutationFn: async (input: {
      id?: string;
      title: string;
      amount: number | null;
      notes: string | null;
      repeatFuture?: boolean;
    }) => {
      assertOnline(isOnline);
      if (!user) throw new Error("Please sign in to manage your checklist.");
      const values: TablesUpdate<"recurring_expense_checklist_month_entries"> = {
        title: input.title.trim(),
        amount: input.amount,
        notes: input.notes,
      };
      if (input.id) {
        const { error } = await supabase
          .from("recurring_expense_checklist_month_entries")
          .update(values)
          .eq("id", input.id)
          .eq("user_id", user.id)
          .eq("month_start", monthStart)
          .is("deleted_at", null);
        if (error) throw error;
        return;
      }

      const sortOrder = checklistQuery.data?.items.length ?? 0;
      if (input.repeatFuture) {
        const { data: series, error: seriesError } = await supabase
          .from("recurring_expense_checklist_series")
          .insert({
            user_id: user.id,
            title: input.title.trim(),
            amount: input.amount,
            notes: input.notes,
            sort_order: sortOrder,
            start_month: monthStart,
          })
          .select("*")
          .single();
        if (seriesError || !series) throw seriesError ?? new Error("Could not create the monthly repeat.");

        const { error: entryError } = await supabase
          .from("recurring_expense_checklist_month_entries")
          .insert(checklistSeriesSnapshot(series, monthStart));
        if (entryError) {
          await supabase
            .from("recurring_expense_checklist_series")
            .delete()
            .eq("id", series.id)
            .eq("user_id", user.id);
          throw entryError;
        }
        return;
      }

      const row = checklistMonthEntry({
        title: input.title.trim(),
        amount: input.amount,
        notes: input.notes,
        userId: user.id,
        monthStart,
        sortOrder,
      });
      const { error } = await supabase.from("recurring_expense_checklist_month_entries").insert(row);
      if (error) throw error;
    },
    onSuccess: invalidate,
    onError: (error: Error) => toast.error(error.message),
  });

  const deleteItem = useMutation({
    mutationFn: async (itemId: string) => {
      assertOnline(isOnline);
      if (!user) throw new Error("Please sign in to manage your checklist.");
      const { error } = await supabase
        .from("recurring_expense_checklist_month_entries")
        .update({ deleted_at: new Date().toISOString() })
        .eq("id", itemId)
        .eq("user_id", user.id)
        .eq("month_start", monthStart)
        .is("deleted_at", null);
      if (error) throw error;
    },
    onSuccess: invalidate,
    onError: (error: Error) => toast.error(error.message),
  });

  const setCompleted = useMutation({
    mutationFn: async ({ itemId, completed }: { itemId: string; completed: boolean }) => {
      assertOnline(isOnline);
      if (!user) throw new Error("Please sign in to manage your checklist.");
      const scope = checklistMonthScope(user.id, monthStart);
      const { error } = await supabase
        .from("recurring_expense_checklist_month_entries")
        .update({ completed_at: completed ? new Date().toISOString() : null })
        .eq("id", itemId)
        .eq("user_id", scope.userId)
        .eq("month_start", scope.monthStart);
      if (error) throw error;
    },
    onMutate: async ({ itemId, completed }) => {
      await queryClient.cancelQueries({ queryKey });
      const previous = queryClient.getQueryData(queryKey);
      queryClient.setQueryData<ChecklistData>(queryKey, (old) => {
        const completedIds = new Set(old?.completedIds ?? []);
        if (completed) completedIds.add(itemId);
        else completedIds.delete(itemId);
        return { items: old?.items ?? [], completedIds: [...completedIds] };
      });
      return { previous };
    },
    onError: (error: Error, _input, context) => {
      if (context?.previous) queryClient.setQueryData(queryKey, context.previous);
      toast.error(error.message);
    },
    onSettled: invalidate,
  });

  const importExpenses = useMutation({
    mutationFn: async ({ expenses, repeatFuture }: { expenses: ChecklistSourceExpense[]; repeatFuture: boolean }) => {
      assertOnline(isOnline);
      if (!user) throw new Error("Please sign in to manage your checklist.");
      if (expenses.length === 0) return;
      const startOrder = checklistQuery.data?.items.length ?? 0;

      if (repeatFuture) {
        const seriesRows: TablesInsert<"recurring_expense_checklist_series">[] = expenses.map((expense, index) => ({
          user_id: user.id,
          title: expense.title,
          amount: Number(expense.amount) || null,
          notes: expense.notes,
          sort_order: startOrder + index,
          start_month: monthStart,
        }));
        const { data: createdSeries, error: seriesError } = await supabase
          .from("recurring_expense_checklist_series")
          .insert(seriesRows)
          .select("*");
        if (seriesError) throw seriesError;
        const series = createdSeries ?? [];
        if (series.length !== expenses.length) throw new Error("Some monthly repeats could not be created.");

        const { error: entryError } = await supabase
          .from("recurring_expense_checklist_month_entries")
          .insert(series.map((item) => checklistSeriesSnapshot(item, monthStart)));
        if (entryError) {
          await supabase
            .from("recurring_expense_checklist_series")
            .delete()
            .eq("user_id", user.id)
            .in("id", series.map((item) => item.id));
          throw entryError;
        }
        return;
      }

      const rows: TablesInsert<"recurring_expense_checklist_month_entries">[] = expenses.map((expense, index) =>
        checklistMonthEntry({
          userId: user.id,
          monthStart,
          title: expense.title,
          amount: Number(expense.amount) || null,
          notes: expense.notes,
          sortOrder: startOrder + index,
        }),
      );
      const { error } = await supabase.from("recurring_expense_checklist_month_entries").insert(rows);
      if (error) throw error;
    },
    onSuccess: invalidate,
    onError: (error: Error) => toast.error(error.message),
  });

  const resetMonth = useMutation({
    mutationFn: async () => {
      assertOnline(isOnline);
      if (!user) throw new Error("Please sign in to manage your checklist.");
      const scope = checklistMonthScope(user.id, monthStart);
      const { error } = await supabase
        .from("recurring_expense_checklist_month_entries")
        .update({ completed_at: null })
        .eq("user_id", scope.userId)
        .eq("month_start", scope.monthStart)
        .is("deleted_at", null);
      if (error) throw error;
    },
    onSuccess: invalidate,
    onError: (error: Error) => toast.error(error.message),
  });

  const clearAll = useMutation({
    mutationFn: async () => {
      assertOnline(isOnline);
      if (!user) throw new Error("Please sign in to manage your checklist.");
      const scope = checklistMonthScope(user.id, monthStart);
      const { error } = await supabase
        .from("recurring_expense_checklist_month_entries")
        .update({ deleted_at: new Date().toISOString() })
        .eq("user_id", scope.userId)
        .eq("month_start", scope.monthStart)
        .is("deleted_at", null);
      if (error) throw error;
    },
    onSuccess: invalidate,
    onError: (error: Error) => toast.error(error.message),
  });

  return {
    items: checklistQuery.data?.items ?? [],
    completedIds: new Set(checklistQuery.data?.completedIds ?? []),
    isLoading: checklistQuery.isLoading,
    isOnline,
    saveItem: saveItem.mutateAsync,
    deleteItem: deleteItem.mutateAsync,
    setCompleted: setCompleted.mutate,
    importExpenses: importExpenses.mutateAsync,
    resetMonth: resetMonth.mutateAsync,
    clearAll: clearAll.mutateAsync,
    isSaving: saveItem.isPending || importExpenses.isPending,
    isUpdating: setCompleted.isPending || resetMonth.isPending || clearAll.isPending,
    isClearingAll: clearAll.isPending,
  };
}