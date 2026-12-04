import type {
  City,
  Order,
  OrderStatus,
  OrderStatusHistory,
  PaymentMethod,
  PaymentStatus,
  Rating,
  Service,
  ServiceCategory,
  ServiceOption,
} from '../generated/prisma/client';
import {
  CityResponse,
  LocalizedText,
  money,
  NullableMoney,
  toCityResponse,
} from '../catalog/catalog.responses';

export type OrderWithRelations = Order & {
  city: City;
  serviceOption: ServiceOption & { service: Service };
  team: { id: string; name: string } | null;
  rating: Rating | null;
};

/** OpenAPI `Rating` (US-21). */
export interface RatingResponse {
  stars: number;
  comment: string | null;
  createdAt: string;
}

export const toRatingResponse = (r: Rating): RatingResponse => ({
  stars: r.stars,
  comment: r.comment,
  createdAt: r.createdAt.toISOString(),
});

/** OpenAPI `Order`. `team` is null until assigned (US-14), `rating` until the customer rates (US-21). */
export interface OrderResponse {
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
  city: CityResponse;
  district: string;
  addressDetails: string | null;
  latitude: number | null;
  longitude: number | null;
  scheduledDate: string;
  timeSlot: string;
  quotedPrice: NullableMoney;
  finalPrice: NullableMoney;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  notes: string | null;
  team: { id: string; name: string } | null;
  cancellationReason: string | null;
  rating: RatingResponse | null;
  createdAt: string;
}

/** `DATE` and `TIME` columns come back as JS Dates in UTC; these convert both ways. */
export const dateColumn = (date: string) => new Date(`${date}T00:00:00Z`);
export const timeColumn = (time: string) => new Date(`1970-01-01T${time}:00Z`);
export const fromDateColumn = (d: Date) => d.toISOString().slice(0, 10);
export const fromTimeColumn = (d: Date) => d.toISOString().slice(11, 16);

export const formatOrderNumber = (n: bigint) => `TM-${n}`;

export type OrderWithHistory = OrderWithRelations & {
  history: OrderStatusHistory[];
};

/** OpenAPI `StatusHistoryEntry`. */
export interface StatusHistoryEntry {
  fromStatus: OrderStatus | null;
  toStatus: OrderStatus;
  reason: string | null;
  changedAt: string;
}

/** OpenAPI `OrderDetail`: the order and its timeline, oldest first. */
export interface OrderDetailResponse extends OrderResponse {
  history: StatusHistoryEntry[];
}

export function toOrderResponse(o: OrderWithRelations): OrderResponse {
  const { service } = o.serviceOption;
  return {
    id: o.id,
    orderNumber: formatOrderNumber(o.orderNumber),
    status: o.status,
    service: {
      serviceId: service.id,
      category: service.category,
      serviceName: { ar: service.nameAr, en: service.nameEn },
      icon: service.icon,
      optionId: o.serviceOption.id,
      optionLabel: { ar: o.serviceOption.labelAr, en: o.serviceOption.labelEn },
    },
    city: toCityResponse(o.city),
    district: o.district,
    addressDetails: o.addressDetails,
    latitude: o.latitude?.toNumber() ?? null,
    longitude: o.longitude?.toNumber() ?? null,
    scheduledDate: fromDateColumn(o.scheduledDate),
    timeSlot: fromTimeColumn(o.timeSlot),
    quotedPrice: money(o.quotedPriceHalalas),
    finalPrice: money(o.finalPriceHalalas),
    paymentMethod: o.paymentMethod,
    paymentStatus: o.paymentStatus,
    notes: o.notes,
    team: o.team && { id: o.team.id, name: o.team.name },
    cancellationReason: o.cancellationReason,
    rating: o.rating && toRatingResponse(o.rating),
    createdAt: o.createdAt.toISOString(),
  };
}

export function toOrderDetailResponse(
  o: OrderWithHistory,
): OrderDetailResponse {
  return {
    ...toOrderResponse(o),
    history: o.history.map((h) => ({
      fromStatus: h.fromStatus,
      toStatus: h.toStatus,
      reason: h.reason,
      changedAt: h.createdAt.toISOString(),
    })),
  };
}
