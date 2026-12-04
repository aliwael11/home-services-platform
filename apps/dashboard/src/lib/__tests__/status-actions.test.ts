import { describe, expect, it } from "vitest";
import { isOpen, needsFinalPrice, sarToHalalas, statusActions } from "../orders/status-actions";

const sar = (amount: number) => ({ amount, currency: "SAR" as const });

describe("statusActions (US-15)", () => {
  it("offers what the API allows, cancel last, never CONFIRMED", () => {
    expect(
      statusActions({
        allowedTransitions: ["CANCELLED", "ON_THE_WAY"],
        quotedPrice: sar(100),
        finalPrice: null,
      }),
    ).toEqual([
      { status: "ON_THE_WAY", label: "الفريق في الطريق", blocked: false },
      { status: "CANCELLED", label: "إلغاء الطلب", blocked: false },
    ]);
    // A NEW order is confirmed by assigning a team, not by a button.
    expect(
      statusActions({
        allowedTransitions: ["CONFIRMED", "CANCELLED"],
        quotedPrice: sar(100),
        finalPrice: null,
      }).map((a) => a.status),
    ).toEqual(["CANCELLED"]);
    expect(
      statusActions({
        allowedTransitions: [],
        quotedPrice: null,
        finalPrice: null,
      }),
    ).toEqual([]);
  });

  it("blocks completing an inspection-priced order until it has a final price (BR-07)", () => {
    const base = { allowedTransitions: ["COMPLETED" as const] };
    expect(statusActions({ ...base, quotedPrice: null, finalPrice: null })[0].blocked).toBe(true);
    expect(statusActions({ ...base, quotedPrice: null, finalPrice: sar(35000) })[0].blocked).toBe(false);
    expect(statusActions({ ...base, quotedPrice: sar(20000), finalPrice: null })[0].blocked).toBe(false);
  });

  it("knows when a price is needed and when an order is open", () => {
    expect(needsFinalPrice({ quotedPrice: null, finalPrice: null })).toBe(true);
    expect(needsFinalPrice({ quotedPrice: sar(1), finalPrice: null })).toBe(false);
    expect(isOpen("IN_PROGRESS")).toBe(true);
    expect(isOpen("COMPLETED")).toBe(false);
    expect(isOpen("CANCELLED")).toBe(false);
  });
});

describe("sarToHalalas", () => {
  it.each([
    ["350", 35000],
    [" 350.5 ", 35050],
    ["350.05", 35005],
    ["0", 0],
    ["1,250", 125000],
    ["٣٥٠", 35000],
    ["٣٥٠٫٧٥", 35075],
    ["100000", 10_000_000],
  ])("%j → %d", (input, expected) => {
    expect(sarToHalalas(input)).toBe(expected);
  });

  it.each(["", "abc", "-5", "1.234", "12.", ".5", "100000.01", "1e3"])("%j is not a price", (input) => {
    expect(sarToHalalas(input)).toBeNull();
  });
});
