import type { OrderStatus } from '../../generated/prisma/enums';

/** Who asks for a status change. Teams act through admins in Release 1.0. */
export type Actor = 'CUSTOMER' | 'ADMIN';

/** PRD §6.3: the only moves an order can make. Final states have none. */
const NEXT: Readonly<Record<OrderStatus, readonly OrderStatus[]>> = {
  NEW: ['CONFIRMED', 'CANCELLED'],
  CONFIRMED: ['ON_THE_WAY', 'CANCELLED'],
  ON_THE_WAY: ['IN_PROGRESS'],
  IN_PROGRESS: ['COMPLETED'],
  COMPLETED: [],
  CANCELLED: [],
};

/** BR-05: a customer may only cancel, and only while the order is NEW. */
const CUSTOMER_MOVES: Readonly<Partial<Record<OrderStatus, OrderStatus[]>>> = {
  NEW: ['CANCELLED'],
};

/** Statuses the actor may move an order to from `from`, in lifecycle order. */
export function allowedTransitions(
  from: OrderStatus,
  actor: Actor,
): OrderStatus[] {
  return actor === 'ADMIN'
    ? [...NEXT[from]]
    : [...(CUSTOMER_MOVES[from] ?? [])];
}

export function canTransition(
  from: OrderStatus,
  to: OrderStatus,
  actor: Actor,
): boolean {
  return allowedTransitions(from, actor).includes(to);
}
