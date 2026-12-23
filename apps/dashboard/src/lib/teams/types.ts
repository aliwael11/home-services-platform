import type { City, ServiceCategory } from "../orders/types";

/** OpenAPI `Team`. */
export interface Team {
  id: string;
  name: string;
  category: ServiceCategory;
  city: City;
  /** Work number, E.164; customers see it while their job is active (US-29). */
  phone: string | null;
  isActive: boolean;
  activeOrders: number;
  completedOrders: number;
  /** Average stars, one decimal; null until the first rating (US-21). */
  averageRating: number | null;
  ratingCount: number;
}

export interface TeamInput {
  name: string;
  category: ServiceCategory;
  cityId: string;
  /** Local or E.164; null removes it. */
  phone: string | null;
}
