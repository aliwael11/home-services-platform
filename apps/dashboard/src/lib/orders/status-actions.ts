import type { AdminOrderDetail, OrderStatus } from "./types";

/** Statuses an admin sets with a button. CONFIRMED comes only from assigning a team (US-14). */
export type StatusTarget = Exclude<OrderStatus, "NEW" | "CONFIRMED">;

export interface StatusAction {
  status: StatusTarget;
  label: string;
  /** BR-07: completing waits for the final price. */
  blocked: boolean;
}

const BUTTON_LABELS: Record<StatusTarget, string> = {
  ON_THE_WAY: "الفريق في الطريق",
  IN_PROGRESS: "بدء التنفيذ",
  COMPLETED: "إكمال الطلب",
  CANCELLED: "إلغاء الطلب",
};

const isTarget = (s: OrderStatus): s is StatusTarget => s !== "NEW" && s !== "CONFIRMED";

/** BR-07: priced after inspection and no final price yet. */
export const needsFinalPrice = (o: Pick<AdminOrderDetail, "quotedPrice" | "finalPrice">) =>
  o.quotedPrice === null && o.finalPrice === null;

export const isOpen = (status: OrderStatus) => status !== "COMPLETED" && status !== "CANCELLED";

/**
 * US-15: the buttons D3 offers, from the API's `allowedTransitions` (never a client-side copy of
 * the state machine). Cancel is listed last, since it opens its own reason form.
 */
export function statusActions(
  o: Pick<AdminOrderDetail, "allowedTransitions" | "quotedPrice" | "finalPrice">,
): StatusAction[] {
  return o.allowedTransitions
    .filter(isTarget)
    .map((status) => ({
      status,
      label: BUTTON_LABELS[status],
      blocked: status === "COMPLETED" && needsFinalPrice(o),
    }))
    .sort((a, b) => Number(a.status === "CANCELLED") - Number(b.status === "CANCELLED"));
}

/** Highest price the API accepts: 100,000 SAR. */
export const MAX_PRICE_SAR = 100_000;

/**
 * "350", "350.5", "٣٥٠٫٥٠", "1,250" → halalas. null when it isn't a price in SAR with at most
 * two decimals, or is above the maximum.
 */
export function sarToHalalas(input: string): number | null {
  const ascii = input
    .trim()
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/٫/g, ".")
    .replace(/[,،٬\s]/g, "");
  if (!/^\d+(\.\d{1,2})?$/.test(ascii)) return null;
  const [whole, frac = ""] = ascii.split(".");
  const halalas = Number(whole) * 100 + Number(frac.padEnd(2, "0"));
  return halalas <= MAX_PRICE_SAR * 100 ? halalas : null;
}
