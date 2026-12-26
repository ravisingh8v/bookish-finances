import { describe, expect, it } from "vitest";
import {
  checklistMonthEntry,
  checklistSeriesSnapshot,
  getMissingChecklistSeriesForMonth,
  groupOneTimeEntries,
  nextChecklistSortOrder,
  shiftChecklistMonth,
  splitChecklistMonth,
  sumChecklistAmounts,
  type ChecklistMonthEntry,
  type ChecklistSeries,
} from "@/lib/recurringChecklist";

const makeSeries = (id: string, startMonth: string): ChecklistSeries => ({
  id,
  user_id: "user-1",
  title: "Rent",
  amount: 1200,
  notes: null,
  sort_order: 0,
  start_month: startMonth,
  created_at: "2026-11-15T00:00:00Z",
});

describe("month-specific recurring checklist entries", () => {
  it("creates a one-time entry only for the selected month", () => {
    const entry = checklistMonthEntry({
      userId: "user-1",
      monthStart: "2026-12-01",
      title: "Electricity",
      amount: 850,
      notes: null,
      sortOrder: 0,
    });

    expect(entry).toMatchObject({ month_start: "2026-12-01", title: "Electricity", amount: 850 });
    expect(entry).not.toHaveProperty("series_id");
  });

  it("starts an opted-in repeat in its selected month and only continues forward", () => {
    const decemberSeries = [{ id: "dec-series", start_month: "2026-12-01" }];

    expect(getMissingChecklistSeriesForMonth(decemberSeries, [], "2026-11-01")).toEqual([]);
    expect(getMissingChecklistSeriesForMonth(decemberSeries, [], "2026-12-01")).toEqual(decemberSeries);
    expect(getMissingChecklistSeriesForMonth(decemberSeries, [], "2027-01-01")).toEqual(decemberSeries);
  });

  it("does not recreate a removed monthly occurrence", () => {
    const decemberSeries = [{ id: "dec-series", start_month: "2026-12-01" }];

    expect(getMissingChecklistSeriesForMonth(decemberSeries, [{ series_id: "dec-series" }], "2026-12-01"))
      .toEqual([]);
  });

  it("keeps each recurring copy tied to the month being opened", () => {
    const entry = checklistSeriesSnapshot(makeSeries("rent-series", "2026-11-01"), "2026-12-01");

    expect(entry).toMatchObject({ series_id: "rent-series", month_start: "2026-12-01", title: "Rent" });
  });

  it("adds the selected month's amounts and treats missing amounts as zero", () => {
    expect(sumChecklistAmounts([{ amount: 1200 }, { amount: 850 }, { amount: null }])).toBe(2050);
  });
});

const makeEntry = (id: string, values: Partial<ChecklistMonthEntry> = {}): ChecklistMonthEntry => ({
  id,
  user_id: "user-1",
  series_id: null,
  month_start: "2026-12-01",
  title: id,
  amount: 100,
  notes: null,
  sort_order: 0,
  completed_at: null,
  deleted_at: null,
  created_at: "2026-12-01T00:00:00Z",
  ...values,
});

describe("setting up a checklist month", () => {
  it("offers repeats without adding them to the month", () => {
    const month = splitChecklistMonth([makeSeries("rent", "2026-12-01")], [], "2027-01-01");

    expect(month.items).toEqual([]);
    expect(month.missingSeries.map((item) => item.id)).toEqual(["rent"]);
  });

  it("never offers a repeat to a month before it started", () => {
    expect(splitChecklistMonth([makeSeries("rent", "2027-01-01")], [], "2026-12-01").missingSeries).toEqual([]);
  });

  it("keeps removed repeats loadable, but not ones that stopped repeating", () => {
    const deleted_at = "2026-12-05T00:00:00Z";
    const month = splitChecklistMonth(
      [makeSeries("rent", "2026-11-01")],
      [
        makeEntry("removed-rent", { series_id: "rent", deleted_at }),
        makeEntry("stopped", { deleted_at }),
        makeEntry("groceries"),
      ],
      "2026-12-01",
    );

    expect(month.items.map((item) => item.id)).toEqual(["groceries"]);
    expect(month.missingSeries).toEqual([]);
    expect(month.removedRepeats.map((item) => item.id)).toEqual(["removed-rent"]);
  });

  it("groups only one-time entries, newest month first", () => {
    const groups = groupOneTimeEntries([
      makeEntry("old", { month_start: "2026-10-01" }),
      makeEntry("second", { sort_order: 2 }),
      makeEntry("first", { sort_order: 1 }),
      makeEntry("repeat", { series_id: "rent" }),
    ]);

    expect(groups.map((group) => [group.month, group.items.map((item) => item.id)])).toEqual([
      ["2026-12-01", ["first", "second"]],
      ["2026-10-01", ["old"]],
    ]);
  });

  it("orders new items last and crosses year boundaries", () => {
    expect(nextChecklistSortOrder([])).toBe(0);
    expect(nextChecklistSortOrder([{ sort_order: 7 }, { sort_order: 2 }])).toBe(8);
    expect(shiftChecklistMonth("2026-12-01", 1)).toBe("2027-01-01");
    expect(shiftChecklistMonth("2027-01-01", -12)).toBe("2026-01-01");
  });
});
