import { supabase } from "@/integrations/supabase/client";
import { fetchAllRows } from "@/lib/fetchAllRows";

export interface BookSummary {
  totalIncome: number;
  totalExpense: number;
}

/** Income and expense per book, across every expense in those books. */
export async function getBookSummaries(
  bookIds: string[],
): Promise<Record<string, BookSummary>> {
  const summaries: Record<string, BookSummary> = {};
  for (const id of bookIds) summaries[id] = { totalIncome: 0, totalExpense: 0 };

  if (bookIds.length === 0) return summaries;

  const rows = await fetchAllRows((afterId, limit) =>
    supabase
      .from("expenses")
      .select("id, book_id, amount, expense_type", { count: "exact" })
      .in("book_id", bookIds)
      .gt("id", afterId)
      .order("id")
      .limit(limit),
  );
  for (const row of rows) {
    const amount = Number(row.amount) || 0;
    if (row.expense_type === "credit") {
      summaries[row.book_id].totalIncome += amount;
    } else {
      summaries[row.book_id].totalExpense += amount;
    }
  }
  return summaries;
}

/** Balance (income - expense) per book. */
export async function getBookTotals(
  bookIds: string[],
): Promise<Record<string, number>> {
  const summaries = await getBookSummaries(bookIds);
  return Object.fromEntries(
    Object.entries(summaries).map(([id, { totalIncome, totalExpense }]) => [
      id,
      totalIncome - totalExpense,
    ]),
  );
}
