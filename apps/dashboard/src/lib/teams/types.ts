import type { City, ServiceCategory } from "../orders/types";

/** OpenAPI `Team`. */
export interface Team {
  id: string;
  name: string;
  category: ServiceCategory;
  city: City;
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
}
