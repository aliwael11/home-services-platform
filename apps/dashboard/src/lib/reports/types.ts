import type { City, LocalizedText, Money } from "@/lib/orders/types";

/** OpenAPI `Stats` (US-22). Counts by service date; revenue from completed orders. */
export interface Stats {
  period: { dateFrom: string; dateTo: string };
  totals: {
    new: number;
    inProgress: number;
    completed: number;
    cancelled: number;
    revenue: NonNullable<Money>;
  };
  byCity: { city: City; orders: number }[];
  byService: { serviceId: string; name: LocalizedText; orders: number }[];
}
