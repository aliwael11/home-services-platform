/** Shapes of the admin orders API (openapi.yaml: AdminOrder, AdminOrderDetail). */

export const ORDER_STATUSES = ["NEW", "CONFIRMED", "ON_THE_WAY", "IN_PROGRESS", "COMPLETED", "CANCELLED"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const SERVICE_CATEGORIES = ["CLEANING", "PEST_CONTROL", "PIGEON_CONTROL"] as const;
export type ServiceCategory = (typeof SERVICE_CATEGORIES)[number];

export interface LocalizedText {
  ar: string;
  en: string;
}

/** Halalas incl. VAT; `null` = priced after inspection. */
export type Money = { amount: number; currency: "SAR" } | null;

export interface City {
  id: string;
  name: LocalizedText;
}

export interface AdminOrder {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  service: {
    serviceId: string;
    category: ServiceCategory;
    serviceName: LocalizedText;
    icon: string | null;
    optionId: string;
    optionLabel: LocalizedText;
  };
  city: City;
  district: string;
  addressDetails: string | null;
  latitude: number | null;
  longitude: number | null;
  scheduledDate: string;
  timeSlot: string;
  quotedPrice: Money;
  finalPrice: Money;
  paymentMethod: "CASH" | "ONLINE";
  paymentStatus: "UNPAID" | "PAID" | "REFUNDED";
  notes: string | null;
  /** Teams arrive in Sprint 4 (US-14, US-19); always null until then. */
  team: { id: string; name: string } | null;
  cancellationReason: string | null;
  createdAt: string;
  customer: { id: string; fullName: string | null; phone: string };
  version: number;
}

export interface HistoryEntry {
  fromStatus: OrderStatus | null;
  toStatus: OrderStatus;
  reason: string | null;
  changedAt: string;
  changedBy: { id: string; fullName: string | null; role: "ADMIN" | "CUSTOMER" };
}

export interface AdminOrderDetail extends AdminOrder {
  history: HistoryEntry[];
  allowedTransitions: OrderStatus[];
}

export interface Page<T> {
  data: T[];
  meta: { page: number; pageSize: number; totalItems: number; totalPages: number };
}
