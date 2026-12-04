import { describe, expect, it } from "vitest";
import { barPercent, parsePeriod, periodLabel, thisMonth, thisWeek } from "../reports/period";

const today = "2027-02-03"; // a Wednesday

describe("D6 period", () => {
  it("defaults to this month, whole calendar month", () => {
    expect(parsePeriod({}, today)).toEqual({ kind: "month", dateFrom: "2027-02-01", dateTo: "2027-02-28" });
    expect(thisMonth("2028-02-10")).toEqual({ dateFrom: "2028-02-01", dateTo: "2028-02-29" });
    expect(thisMonth("2026-12-31")).toEqual({ dateFrom: "2026-12-01", dateTo: "2026-12-31" });
  });

  it("this week runs Sunday to Saturday", () => {
    expect(parsePeriod({ period: "week" }, today)).toEqual({
      kind: "week",
      dateFrom: "2027-01-31",
      dateTo: "2027-02-06",
    });
    expect(thisWeek("2027-01-31")).toEqual({ dateFrom: "2027-01-31", dateTo: "2027-02-06" }); // a Sunday
    expect(thisWeek("2027-02-06")).toEqual({ dateFrom: "2027-01-31", dateTo: "2027-02-06" }); // a Saturday
  });

  it("takes custom dates, which win over a preset", () => {
    expect(parsePeriod({ period: "week", dateFrom: "2026-12-01", dateTo: "2027-01-31" }, today)).toEqual({
      kind: "custom",
      dateFrom: "2026-12-01",
      dateTo: "2027-01-31",
    });
  });

  it.each([
    [{ dateFrom: "2027-02-01" }, "اختر تاريخ البداية والنهاية."],
    [{ dateFrom: "2027-02-30", dateTo: "2027-03-01" }, "اختر تاريخ البداية والنهاية."],
    [{ dateFrom: "2027-02-10", dateTo: "2027-02-01" }, "تاريخ النهاية قبل تاريخ البداية."],
    [{ dateFrom: "2027-01-01", dateTo: "2028-01-02" }, "الفترة لا تزيد عن 366 يوماً."],
  ])("unusable custom dates %o fall back to this month", (params, error) => {
    expect(parsePeriod(params, today)).toEqual({ kind: "month", dateFrom: "2027-02-01", dateTo: "2027-02-28", error });
  });

  it("labels the period in Arabic with Latin digits", () => {
    expect(periodLabel({ dateFrom: "2027-02-01", dateTo: "2027-02-28" })).toBe("1 فبراير 2027 – 28 فبراير 2027");
    expect(periodLabel({ dateFrom: "2027-02-01", dateTo: "2027-02-01" })).toBe("1 فبراير 2027");
  });

  it("sizes bars against the busiest row", () => {
    expect(barPercent(148, 148)).toBe(100);
    expect(barPercent(37, 148)).toBe(25);
    expect(barPercent(1, 1000)).toBe(2);
    expect(barPercent(0, 10)).toBe(0);
    expect(barPercent(0, 0)).toBe(0);
  });
});
