import type { Money, OrderStatus, ServiceCategory } from "./types";

/** Arabic labels, same wording as the mobile app and the UI design. */
export const STATUS_LABELS: Record<OrderStatus, string> = {
  NEW: "جديد",
  CONFIRMED: "تم التأكيد",
  ON_THE_WAY: "الفريق في الطريق",
  IN_PROGRESS: "جاري التنفيذ",
  COMPLETED: "مكتمل",
  CANCELLED: "ملغي",
};

/** Tailwind classes for the status pill (tokens in globals.css). */
export const STATUS_CLASSES: Record<OrderStatus, string> = {
  NEW: "bg-st-new-bg text-st-new",
  CONFIRMED: "bg-st-confirmed-bg text-st-confirmed",
  ON_THE_WAY: "bg-st-on-the-way-bg text-st-on-the-way",
  IN_PROGRESS: "bg-st-in-progress-bg text-st-in-progress",
  COMPLETED: "bg-primary-soft text-primary",
  CANCELLED: "bg-st-cancelled-bg text-st-cancelled",
};

export const CATEGORY_LABELS: Record<ServiceCategory, string> = {
  CLEANING: "النظافة",
  PEST_CONTROL: "مكافحة الحشرات",
  PIGEON_CONTROL: "طارد الحمام",
};

export const PAYMENT_LABELS = { CASH: "كاش عند الخدمة", ONLINE: "دفع إلكتروني" } as const;
export const PAYMENT_STATUS_LABELS = { UNPAID: "غير مدفوع", PAID: "مدفوع", REFUNDED: "مسترد" } as const;

const sar = new Intl.NumberFormat("en-US", { minimumFractionDigits: 0, maximumFractionDigits: 2 });
const sar2 = new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** 17250 halalas → "172.50 ر.س"; 45000 → "450 ر.س"; null → priced after inspection. */
export function formatMoney(m: Money): string {
  if (!m) return "بعد المعاينة";
  const riyals = m.amount / 100;
  return `${(Number.isInteger(riyals) ? sar : sar2).format(riyals)} ر.س`;
}

/** "16:00" → "4:00 م" (12-hour, Arabic AM/PM, Latin digits as in the design). */
export function formatSlot(hhmm: string): string {
  const [h, m] = hhmm.split(":").map(Number);
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, "0")} ${h < 12 ? "ص" : "م"}`;
}

const RIYADH_OFFSET_MS = 3 * 60 * 60 * 1000; // UTC+3, no DST

/** Today's date in Riyadh, "YYYY-MM-DD". */
export const riyadhToday = (now: Date = new Date()) =>
  new Date(now.getTime() + RIYADH_OFFSET_MS).toISOString().slice(0, 10);

const dayMonth = new Intl.DateTimeFormat("ar-u-nu-latn-ca-gregory", {
  weekday: "long",
  day: "numeric",
  month: "long",
  timeZone: "UTC",
});

/** A calendar date as "اليوم" / "غداً" / "أمس" (the same words as the app) or "السبت 5 ديسمبر". */
export function formatDay(date: string, today: string): string {
  const days = Math.round((Date.parse(`${date}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / 86_400_000);
  if (days === 0) return "اليوم";
  if (days === 1) return "غداً";
  if (days === -1) return "أمس";
  return dayMonth.format(new Date(`${date}T00:00:00Z`)).replace("،", "");
}

/** The visit: "اليوم، 4:00 م". */
export const formatVisit = (date: string, slot: string, today: string) =>
  `${formatDay(date, today)}، ${formatSlot(slot)}`;

/** A moment (ISO, UTC) in Riyadh time: "اليوم، 9:15 ص" or "الخميس 3 ديسمبر، 9:15 ص". */
export function formatMoment(iso: string, today: string): string {
  const riyadh = new Date(Date.parse(iso) + RIYADH_OFFSET_MS).toISOString();
  return formatVisit(riyadh.slice(0, 10), riyadh.slice(11, 16), today);
}

/** "+966551234567" → "0551234567", the way people in Saudi say it. */
export const localPhone = (e164: string) => (e164.startsWith("+966") ? `0${e164.slice(4)}` : e164);

const fullDate = new Intl.DateTimeFormat("ar-u-nu-latn-ca-gregory", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

/** "2026-12-03" → "الخميس 3 ديسمبر 2026". */
export const formatFullDate = (date: string) => fullDate.format(new Date(`${date}T00:00:00Z`)).replace("،", "");

/** Prices include 15% VAT (BR-08): 17250 → { base: 15000, vat: 2250 } halalas. */
export function vatBreakdown(totalHalalas: number): { base: number; vat: number } {
  const base = Math.round(totalHalalas / 1.15);
  return { base, vat: totalHalalas - base };
}

/** Who made a status change, for the history: "أحمد الشهراني" or "سارة (العميل)". */
export function actorLabel(by: { fullName: string | null; role: "ADMIN" | "CUSTOMER" }): string {
  if (by.role === "CUSTOMER") return by.fullName ? `${by.fullName} (العميل)` : "العميل";
  return by.fullName ?? "مدير النظام";
}

/** The customer's name, or a label when there is none (US-23: the account may be deleted). */
export function customerLabel(c: { fullName: string | null; deleted: boolean }): string {
  return c.deleted ? "عميل محذوف" : (c.fullName ?? "عميل بدون اسم");
}

/** wa.me wants the number without "+". */
export const whatsappUrl = (e164: string) => `https://wa.me/${e164.replace(/^\+/, "")}`;

/** "4 من 5" for screen readers and titles. */
export const starsLabel = (stars: number) => `${stars} من 5`;

/** Arabic count of ratings: "تقييم واحد", "تقييمان", "3 تقييمات", "11 تقييماً". */
export function ratingCountLabel(n: number): string {
  if (n === 1) return "تقييم واحد";
  if (n === 2) return "تقييمان";
  if (n >= 3 && n <= 10) return `${n} تقييمات`;
  return `${n} تقييماً`;
}

/** A team's rating on D5: "★ 4.3 · 3 تقييمات", or a note when there are none. */
export const teamRatingLabel = (average: number | null, count: number) =>
  average === null ? "لا تقييمات بعد" : `★ ${average.toFixed(1)} · ${ratingCountLabel(count)}`;
