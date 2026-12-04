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
  /** Null until ratings arrive (US-21). */
  averageRating: number | null;
}

export interface TeamInput {
  name: string;
  category: ServiceCategory;
  cityId: string;
}
