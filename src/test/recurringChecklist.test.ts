import { describe, expect, it } from "vitest";
import {
  checklistMonthEntry,
  checklistMonthScope,
  checklistSeriesSnapshot,
  getMissingChecklistSeriesForMonth,
  sumChecklistAmounts,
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

  it("scopes Clear All to the selected month", () => {
    expect(checklistMonthScope("user-1", "2026-12-01")).toEqual({
      userId: "user-1",
      monthStart: "2026-12-01",
    });
  });

  it("adds the selected month's amounts and treats missing amounts as zero", () => {
    expect(sumChecklistAmounts([{ amount: 1200 }, { amount: 850 }, { amount: null }])).toBe(2050);
  });
});