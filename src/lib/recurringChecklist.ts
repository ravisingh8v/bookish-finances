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

export function checklistMonthScope(userId: string, monthStart: string) {
  return { userId, monthStart };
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