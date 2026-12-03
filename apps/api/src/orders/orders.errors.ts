import { HttpStatus } from '@nestjs/common';
import { AppError, ErrorCode } from '../common/errors/app-error';
import type { OrderStatus } from '../generated/prisma/enums';

/** Stable codes for clients (docs/02-design/api-design.md §5). */
export const OrderErrorCode = {
  SLOT_UNAVAILABLE: 'ORDER_SLOT_UNAVAILABLE',
  SERVICE_UNAVAILABLE: 'SERVICE_UNAVAILABLE',
  CITY_UNAVAILABLE: 'CITY_UNAVAILABLE',
  PAYMENT_METHOD_UNAVAILABLE: 'PAYMENT_METHOD_UNAVAILABLE',
  IDEMPOTENCY_KEY_REUSED: 'IDEMPOTENCY_KEY_REUSED',
  INVALID_TRANSITION: 'ORDER_INVALID_TRANSITION',
} as const;

const rule = (code: string, title: string, detail?: string) =>
  class extends AppError {
    constructor() {
      super(code, HttpStatus.UNPROCESSABLE_ENTITY, title, detail);
    }
  };

/** BR-01 / BR-02: date outside today + 14 days, slot too soon, or not a slot. */
export const SlotUnavailableError = rule(
  OrderErrorCode.SLOT_UNAVAILABLE,
  'This date or time slot cannot be booked',
);
/** The option, or its service, is hidden or deleted. */
export const ServiceUnavailableError = rule(
  OrderErrorCode.SERVICE_UNAVAILABLE,
  'This service option is not available',
);
export const CityUnavailableError = rule(
  OrderErrorCode.CITY_UNAVAILABLE,
  'This city is not served',
);
/** Online payment waits for a gateway (PRD Q2); Sprint 2 is cash only. */
export const PaymentMethodUnavailableError = rule(
  OrderErrorCode.PAYMENT_METHOD_UNAVAILABLE,
  'This payment method is not available yet',
);
export const IdempotencyKeyReusedError = rule(
  OrderErrorCode.IDEMPOTENCY_KEY_REUSED,
  'This Idempotency-Key was already used for a different booking',
  'Generate a new key for each new booking attempt.',
);

/** Unknown order, or someone else's: both 404, so order ids cannot be probed. */
export class OrderNotFoundError extends AppError {
  constructor() {
    super(ErrorCode.NOT_FOUND, HttpStatus.NOT_FOUND, 'Order not found');
  }
}

/** PRD §6.3 / BR-05: the state machine forbids this change (or the order moved meanwhile). */
export class InvalidTransitionError extends AppError {
  constructor(from: OrderStatus, to: OrderStatus) {
    super(
      OrderErrorCode.INVALID_TRANSITION,
      HttpStatus.CONFLICT,
      'This status change is not allowed',
      `Cannot move order from ${from} to ${to}.`,
    );
  }
}
