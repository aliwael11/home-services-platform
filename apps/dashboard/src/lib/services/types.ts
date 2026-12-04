import type { LocalizedText, Money, ServiceCategory } from "../orders/types";

/** OpenAPI `ServiceOption`. `price: null` = priced after inspection (BR-07). */
export interface ServiceOption {
  id: string;
  label: LocalizedText;
  price: Money;
  sortOrder: number;
}

/** OpenAPI `AdminService`. */
export interface AdminService {
  id: string;
  category: ServiceCategory;
  slug: string;
  name: LocalizedText;
  description: LocalizedText;
  icon: string | null;
  startingPrice: Money;
  options: ServiceOption[];
  isVisible: boolean;
  sortOrder: number;
  orderCount: number;
}

export interface ServiceInput {
  category: ServiceCategory;
  slug: string;
  name: LocalizedText;
  description: LocalizedText;
  icon: string | null;
}

/** OpenAPI `ServiceOptionInput`: halalas, or null for "after inspection". */
export interface OptionInput {
  label: LocalizedText;
  priceAmount: number | null;
}
