import type { Tables, TablesInsert } from "@/integrations/supabase/types";

export type ChecklistSeries = Tables<"recurring_expense_checklist_series">;
export type ChecklistMonthEntry = Tables<"recurring_expense_checklist_month_entries">;

export function checklistMonthEntry(input: {
  userId: string;
  monthStart: string;
  title: string;
  amount: number | null;
  notes: string | null;
  sortOrder: number;
}): TablesInsert<"recurring_expense_checklist_month_entries"> {
  return {
    user_id: input.userId,
    month_start: input.monthStart,
    title: input.title,
    amount: input.amount,
    notes: input.notes,
    sort_order: input.sortOrder,
  };
}

export function getMissingChecklistSeriesForMonth<T extends Pick<ChecklistSeries, "id" | "start_month">>(
  series: T[],
  existingEntries: Pick<ChecklistMonthEntry, "series_id">[],
  monthStart: string,
): T[] {
  const existingSeriesIds = new Set(
    existingEntries.flatMap((entry) => entry.series_id ? [entry.series_id] : []),
  );

  return series.filter(
    (item) => item.start_month <= monthStart && !existingSeriesIds.has(item.id),
  );
}

export function checklistSeriesSnapshot(
  series: ChecklistSeries,
  monthStart: string,
): TablesInsert<"recurring_expense_checklist_month_entries"> {
  return {
    user_id: series.user_id,
    series_id: series.id,
    month_start: monthStart,
    title: series.title,
    amount: series.amount,
    notes: series.notes,
    sort_order: series.sort_order,
  };
}

export function sumChecklistAmounts(items: Pick<ChecklistMonthEntry, "amount">[]) {
  return items.reduce(
    (total, item) => total + (item.amount == null ? 0 : Number(item.amount)),
    0,
  );
}

/**
 * Split everything stored for a month into what is shown and what can still be
 * loaded. Nothing here writes: repeats are only added once the user confirms.
 */
export function splitChecklistMonth(
  series: ChecklistSeries[],
  entries: ChecklistMonthEntry[],
  monthStart: string,
) {
  const seriesIds = new Set(series.map((item) => item.id));
  return {
    items: entries.filter((entry) => entry.deleted_at === null),
    /** Repeats this month has never been asked about. */
    missingSeries: getMissingChecklistSeriesForMonth(series, entries, monthStart),
    /** Active repeats that were removed or skipped for this month only. */
    removedRepeats: entries.filter(
      (entry) =>
        entry.deleted_at !== null &&
        entry.series_id !== null &&
        seriesIds.has(entry.series_id),
    ),
  };
}

/** One-time entries by month, newest month first. Repeats are offered separately. */
export function groupOneTimeEntries(entries: ChecklistMonthEntry[]) {
  const months = new Map<string, ChecklistMonthEntry[]>();
  for (const entry of entries) {
    if (entry.series_id !== null || entry.deleted_at !== null) continue;
    months.set(entry.month_start, [...(months.get(entry.month_start) ?? []), entry]);
  }
  return [...months]
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([month, items]) => ({
      month,
      items: items.sort((a, b) => a.sort_order - b.sort_order),
    }));
}

export function nextChecklistSortOrder(entries: Pick<ChecklistMonthEntry, "sort_order">[]) {
  return entries.reduce((next, entry) => Math.max(next, entry.sort_order + 1), 0);
}

export const checklistTitleKey = (title: string) => title.trim().toLowerCase();

export const checklistMonthKey = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-01`;

export function shiftChecklistMonth(monthStart: string, delta: number) {
  const [year, month] = monthStart.split("-").map(Number);
  return checklistMonthKey(new Date(year, month - 1 + delta, 1));
}

export const checklistMonthLabel = (monthStart: string) =>
  new Date(`${monthStart}T12:00:00`).toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
  });
