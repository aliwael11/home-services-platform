import { describe, expect, it } from "vitest";
import { canonicalOrdersHref, hasFilters, ordersHref, pageWindow, parseFilters, toQueryString } from "../orders/query";

const CITY = "3f2b8c1e-4d5a-4b6c-9e7f-0a1b2c3d4e5f";

describe("parseFilters", () => {
  it("reads every filter from the URL", () => {
    expect(
      parseFilters({
        status: "NEW",
        category: "PEST_CONTROL",
        cityId: CITY,
        dateFrom: "2026-12-01",
        dateTo: "2026-12-31",
        q: " TM-1041 ",
        page: "3",
      }),
    ).toEqual({
      status: "NEW",
      category: "PEST_CONTROL",
      cityId: CITY,
      dateFrom: "2026-12-01",
      dateTo: "2026-12-31",
      q: "TM-1041",
      page: 3,
    });
  });

  it("treats the empty values of a submitted form as no filter", () => {
    expect(parseFilters({ status: "", category: "", cityId: "", dateFrom: "", dateTo: "", q: "  " })).toEqual({});
  });

  it("accepts lower-case enum values from hand-typed links", () => {
    expect(parseFilters({ status: "on_the_way", category: "cleaning" })).toEqual({
      status: "ON_THE_WAY",
      category: "CLEANING",
    });
  });

  it.each([
    [{ status: "LOST" }],
    [{ category: "GARDENING" }],
    [{ cityId: "abha" }],
    [{ dateFrom: "2026-02-30" }],
    [{ dateFrom: "05-12-2026" }],
    [{ page: "0" }],
    [{ page: "1" }],
    [{ page: "2.5" }],
    [{ page: "abc" }],
  ])("drops what the API would refuse: %j", (params) => {
    expect(parseFilters(params)).toEqual({});
  });

  it("reads the team filter (US-14) and drops a bad one", () => {
    expect(parseFilters({ teamId: CITY })).toEqual({ teamId: CITY });
    expect(parseFilters({ teamId: "team-1" })).toEqual({});
    expect(hasFilters({ teamId: CITY })).toBe(true);
    expect(toQueryString({ teamId: CITY, status: "CONFIRMED" })).toBe(`?status=CONFIRMED&teamId=${CITY}`);
  });

  it("drops an end date before the start date", () => {
    expect(parseFilters({ dateFrom: "2026-12-07", dateTo: "2026-12-05" })).toEqual({ dateFrom: "2026-12-07" });
  });

  it("takes the first of repeated values and caps the search at 50 characters", () => {
    expect(parseFilters({ status: ["NEW", "COMPLETED"], q: "x".repeat(80) })).toEqual({
      status: "NEW",
      q: "x".repeat(50),
    });
  });
});

describe("toQueryString / ordersHref", () => {
  it("writes filters in a stable order and leaves out page 1", () => {
    expect(toQueryString({ q: "0551234567", status: "NEW", page: 1 })).toBe("?status=NEW&q=0551234567");
    expect(toQueryString({})).toBe("");
  });

  it("keeps the filters when changing page", () => {
    expect(ordersHref({ status: "NEW", page: 2 }, { page: 3 })).toBe("/orders?status=NEW&page=3");
  });

  it("goes back to page 1 when a filter changes", () => {
    expect(ordersHref({ status: "NEW", page: 4 }, { category: "CLEANING" })).toBe(
      "/orders?status=NEW&category=CLEANING",
    );
  });

  it("round-trips through parseFilters", () => {
    const f = { status: "CANCELLED", cityId: CITY, dateFrom: "2026-12-01", q: "+966551234567", page: 2 } as const;
    const params = Object.fromEntries(new URLSearchParams(toQueryString(f)));
    expect(parseFilters(params)).toEqual(f);
  });

  it("knows when any filter is set", () => {
    expect(hasFilters({})).toBe(false);
    expect(hasFilters({ page: 3 })).toBe(false);
    expect(hasFilters({ q: "TM-1" })).toBe(true);
  });
});

describe("pageWindow", () => {
  it.each([
    [1, 1, [1]],
    [1, 3, [1, 2, 3]],
    [6, 20, [1, null, 4, 5, 6, 7, 8, null, 20]],
    [1, 20, [1, 2, 3, null, 20]],
    [20, 20, [1, null, 18, 19, 20]],
    [4, 7, [1, 2, 3, 4, 5, 6, 7]],
  ])("page %i of %i", (current, total, expected) => {
    expect(pageWindow(current, total)).toEqual(expected);
  });
});

describe("canonicalOrdersHref", () => {
  it("drops the empty fields a submitted form sends", () => {
    expect(canonicalOrdersHref({ q: "", status: "NEW", cityId: "", category: "", dateFrom: "", dateTo: "" })).toBe(
      "/orders?status=NEW",
    );
  });

  it("drops values the API would refuse and fixes case", () => {
    expect(canonicalOrdersHref({ status: "new", page: "1", sort: "price" })).toBe("/orders?status=NEW");
  });

  it("leaves a clean URL alone, in any order, so there is no redirect loop", () => {
    expect(canonicalOrdersHref({})).toBeNull();
    expect(canonicalOrdersHref({ q: "TM-1041", status: "NEW", page: "2" })).toBeNull();
    const href = canonicalOrdersHref({ q: "", status: "on_the_way" })!;
    const again = Object.fromEntries(new URL(href, "http://x").searchParams);
    expect(canonicalOrdersHref(again)).toBeNull();
  });
});
