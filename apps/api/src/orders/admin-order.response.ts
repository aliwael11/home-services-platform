import type { OrderStatus, UserRole } from '../generated/prisma/enums';
import { allowedTransitions } from './domain/order-lifecycle';
import {
  OrderResponse,
  StatusHistoryEntry,
  toOrderResponse,
} from './order.response';
import type { AdminOrderDetailRow, AdminOrderRow } from './orders.repository';

/** OpenAPI `AdminOrder`: the order plus who booked it and its lock version. */
export interface AdminOrderResponse extends OrderResponse {
  customer: {
    id: string;
    fullName: string | null;
    phone: string;
    /** The customer deleted the account (US-23): no name and an empty phone. */
    deleted: boolean;
  };
  version: number;
}

/** OpenAPI `AdminOrderDetail` (US-16). */
export interface AdminOrderDetailResponse extends AdminOrderResponse {
  history: (StatusHistoryEntry & {
    changedBy: { id: string; fullName: string | null; role: UserRole };
  })[];
  /** What the dashboard may offer next (PRD §6.3, as an admin). */
  allowedTransitions: OrderStatus[];
}

export function toAdminOrderResponse(o: AdminOrderRow): AdminOrderResponse {
  return {
    ...toOrderResponse(o),
    customer: {
      id: o.customer.id,
      fullName: o.customer.fullName,
      // Customers always have a phone until they delete the account.
      phone: o.customer.phone ?? '',
      deleted: o.customer.deletedAt !== null,
    },
    version: o.version,
  };
}

export function toAdminOrderDetailResponse(
  o: AdminOrderDetailRow,
): AdminOrderDetailResponse {
  return {
    ...toAdminOrderResponse(o),
    history: o.history.map((h) => ({
      fromStatus: h.fromStatus,
      toStatus: h.toStatus,
      reason: h.reason,
      changedAt: h.createdAt.toISOString(),
      changedBy: h.changedBy,
    })),
    allowedTransitions: allowedTransitions(o.status, 'ADMIN'),
  };
}
