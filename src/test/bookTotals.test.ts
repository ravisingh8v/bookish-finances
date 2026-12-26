import { beforeEach, describe, expect, it, vi } from "vitest";
import { getBookSummaries, getBookTotals } from "@/lib/bookTotals";

type Row = { id: string; book_id: string; amount: number; expense_type: string };

const db = vi.hoisted(() => ({
  rows: [] as Row[],
  serverCap: 1000,
  requests: 0,
  error: null as Error | null,
}));

// Mimics PostgREST: rows are capped per request, `count` is not.
vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from: () => {
      let rows = [...db.rows];
      const query = {
        select: () => query,
        in: (_: string, ids: string[]) => {
          rows = rows.filter((row) => ids.includes(row.book_id));
          return query;
        },
        gt: (_: string, id: string) => {
          rows = rows.filter((row) => row.id > id);
          return query;
        },
        order: () => {
          rows.sort((a, b) => (a.id < b.id ? -1 : 1));
          return query;
        },
        limit: async (size: number) => {
          db.requests += 1;
          if (db.error) return { data: null, count: null, error: db.error };
          return {
            data: rows.slice(0, Math.min(size, db.serverCap)),
            count: rows.length,
            error: null,
          };
        },
      };
      return query;
    },
  },
}));

const addRows = (bookId: string, count: number, amount: number, type = "debit") => {
  for (let i = 0; i < count; i += 1) {
    db.rows.push({
      id: `a${String(db.rows.length).padStart(6, "0")}`,
      book_id: bookId,
      amount,
      expense_type: type,
    });
  }
};

describe("book totals", () => {
  beforeEach(() => {
    db.rows = [];
    db.serverCap = 1000;
    db.requests = 0;
    db.error = null;
  });

  it("matches the single-book summary when all books exceed the row cap", async () => {
    addRows("a", 900, 10);
    addRows("b", 700, 5);
    addRows("b", 1, 10000, "credit");

    const list = await getBookTotals(["a", "b"]);
    expect(list).toEqual({ a: -9000, b: 6500 });
    for (const id of ["a", "b"]) {
      const { totalIncome, totalExpense } = (await getBookSummaries([id]))[id];
      expect(list[id]).toBe(totalIncome - totalExpense);
    }
  });

  it("counts every row in one large book, even with a lower server cap", async () => {
    db.serverCap = 400;
    addRows("a", 2500, 1);
    expect(await getBookTotals(["a"])).toEqual({ a: -2500 });
  });

  it("uses one request for exactly one full batch", async () => {
    addRows("a", 1000, 1);
    expect(await getBookTotals(["a"])).toEqual({ a: -1000 });
    expect(db.requests).toBe(1);
  });

  it("returns zero for empty books and skips the request without books", async () => {
    expect(await getBookTotals([])).toEqual({});
    expect(db.requests).toBe(0);
    expect(await getBookTotals(["a"])).toEqual({ a: 0 });
  });

  it("surfaces query errors", async () => {
    db.error = new Error("nope");
    await expect(getBookTotals(["a"])).rejects.toThrow("nope");
  });
});
