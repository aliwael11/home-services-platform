import { describe, expect, it } from "vitest";
import {
  actorLabel,
  customerLabel,
  formatDay,
  formatFullDate,
  formatMoment,
  formatMoney,
  formatSlot,
  formatVisit,
  localPhone,
  ratingCountLabel,
  starsLabel,
  teamRatingLabel,
  riyadhToday,
  STATUS_CLASSES,
  STATUS_LABELS,
  vatBreakdown,
  whatsappUrl,
} from "../orders/format";
import { ORDER_STATUSES } from "../orders/types";

describe("formatMoney", () => {
  it.each([
    [17250, "172.50 ر.س"],
    [45000, "450 ر.س"],
    [4875000, "48,750 ر.س"],
    [1, "0.01 ر.س"],
  ])("%i halalas → %s", (amount, text) => {
    expect(formatMoney({ amount, currency: "SAR" })).toBe(text);
  });

  it("says when the price comes after inspection", () => {
    expect(formatMoney(null)).toBe("بعد المعاينة");
  });
});

describe("dates and times (Riyadh, UTC+3)", () => {
  it.each([
    ["08:00", "8:00 ص"],
    ["10:30", "10:30 ص"],
    ["12:00", "12:00 م"],
    ["16:00", "4:00 م"],
    ["00:15", "12:15 ص"],
  ])("slot %s → %s", (slot, text) => expect(formatSlot(slot)).toBe(text));

  it("today in Riyadh turns over at 21:00 UTC", () => {
    expect(riyadhToday(new Date("2026-12-03T20:59:00Z"))).toBe("2026-12-03");
    expect(riyadhToday(new Date("2026-12-03T21:00:00Z"))).toBe("2026-12-04");
  });

  it("names nearby days in words", () => {
    expect(formatDay("2026-12-03", "2026-12-03")).toBe("اليوم");
    expect(formatDay("2026-12-04", "2026-12-03")).toBe("غداً");
    expect(formatDay("2026-12-02", "2026-12-03")).toBe("أمس");
    expect(formatDay("2026-12-05", "2026-12-03")).toBe("السبت 5 ديسمبر");
  });

  it("formats the visit and moments in Riyadh time", () => {
    expect(formatVisit("2026-12-03", "16:00", "2026-12-03")).toBe("اليوم، 4:00 م");
    // 06:15 UTC = 09:15 in Riyadh.
    expect(formatMoment("2026-12-03T06:15:00Z", "2026-12-03")).toBe("اليوم، 9:15 ص");
    // 22:00 UTC on the 2nd is already 01:00 on the 3rd in Riyadh.
    expect(formatMoment("2026-12-02T22:00:00Z", "2026-12-03")).toBe("اليوم، 1:00 ص");
  });

  it("writes the full date for the page header", () => {
    expect(formatFullDate("2026-12-03")).toBe("الخميس 3 ديسمبر 2026");
  });
});

describe("labels", () => {
  it("has a label and a colour for every status", () => {
    for (const s of ORDER_STATUSES) {
      expect(STATUS_LABELS[s]).toBeTruthy();
      expect(STATUS_CLASSES[s]).toMatch(/^bg-\S+ text-\S+$/);
    }
  });

  it("says who changed a status", () => {
    expect(actorLabel({ fullName: "Sara", role: "CUSTOMER" })).toBe("Sara (العميل)");
    expect(actorLabel({ fullName: null, role: "CUSTOMER" })).toBe("العميل");
    expect(actorLabel({ fullName: "أحمد الشهراني", role: "ADMIN" })).toBe("أحمد الشهراني");
    expect(actorLabel({ fullName: null, role: "ADMIN" })).toBe("مدير النظام");
  });
});

describe("customerLabel", () => {
  it("shows the name, or why there is none", () => {
    expect(customerLabel({ fullName: "سارة", deleted: false })).toBe("سارة");
    expect(customerLabel({ fullName: null, deleted: false })).toBe("عميل بدون اسم");
    expect(customerLabel({ fullName: null, deleted: true })).toBe("عميل محذوف");
  });
});

describe("money and contact helpers", () => {
  it("splits a VAT-inclusive total (15%)", () => {
    expect(vatBreakdown(17250)).toEqual({ base: 15000, vat: 2250 });
    const odd = vatBreakdown(9999);
    expect(odd.base + odd.vat).toBe(9999);
  });

  it("shows Saudi numbers the local way and links WhatsApp", () => {
    expect(localPhone("+966551234567")).toBe("0551234567");
    expect(localPhone("+201001234567")).toBe("+201001234567");
    expect(whatsappUrl("+966551234567")).toBe("https://wa.me/966551234567");
  });
});

describe("ratings (US-21)", () => {
  it("counts ratings the Arabic way", () => {
    expect(ratingCountLabel(1)).toBe("تقييم واحد");
    expect(ratingCountLabel(2)).toBe("تقييمان");
    expect(ratingCountLabel(3)).toBe("3 تقييمات");
    expect(ratingCountLabel(10)).toBe("10 تقييمات");
    expect(ratingCountLabel(11)).toBe("11 تقييماً");
    expect(ratingCountLabel(250)).toBe("250 تقييماً");
  });

  it("shows a team's average with one decimal and the count", () => {
    expect(teamRatingLabel(4.3, 3)).toBe("★ 4.3 · 3 تقييمات");
    expect(teamRatingLabel(4, 1)).toBe("★ 4.0 · تقييم واحد");
    expect(teamRatingLabel(null, 0)).toBe("لا تقييمات بعد");
  });

  it("labels stars for screen readers", () => {
    expect(starsLabel(4)).toBe("4 من 5");
  });
});
