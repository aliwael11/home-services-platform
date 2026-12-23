import { HttpStatus } from '@nestjs/common';
import { AppError, ErrorCode } from '../common/errors/app-error';
import type { OrderStatus } from '../generated/prisma/enums';

/** Stable codes for clients (docs/02-design/api-design.md §5). */
export const OrderErrorCode = {
  SLOT_UNAVAILABLE: 'ORDER_SLOT_UNAVAILABLE',
  TOO_MANY_NEW: 'ORDER_TOO_MANY_NEW',
  SERVICE_UNAVAILABLE: 'SERVICE_UNAVAILABLE',
  CITY_UNAVAILABLE: 'CITY_UNAVAILABLE',
  PAYMENT_METHOD_UNAVAILABLE: 'PAYMENT_METHOD_UNAVAILABLE',
  IDEMPOTENCY_KEY_REUSED: 'IDEMPOTENCY_KEY_REUSED',
  INVALID_TRANSITION: 'ORDER_INVALID_TRANSITION',
  VERSION_CONFLICT: 'ORDER_VERSION_CONFLICT',
  TEAM_UNAVAILABLE: 'TEAM_UNAVAILABLE',
  TEAM_CATEGORY_MISMATCH: 'TEAM_CATEGORY_MISMATCH',
  PRICE_REQUIRED: 'ORDER_PRICE_REQUIRED',
  CLOSED: 'ORDER_CLOSED',
  NOT_COMPLETED: 'ORDER_NOT_COMPLETED',
  ALREADY_RATED: 'ORDER_ALREADY_RATED',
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
/** BR-09: the customer already has the most orders that may wait for confirmation. */
export const TooManyNewOrdersError = rule(
  OrderErrorCode.TOO_MANY_NEW,
  'Too many orders are waiting for confirmation',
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

/** US-14: the team is unknown or deactivated, so it can't take new orders. */
export const TeamUnavailableError = rule(
  OrderErrorCode.TEAM_UNAVAILABLE,
  'This team cannot take orders',
  'The team does not exist or is deactivated.',
);

/** BR-04: a team only serves its own category. */
export const TeamCategoryMismatchError = rule(
  OrderErrorCode.TEAM_CATEGORY_MISMATCH,
  "This team can't serve this service",
  "The team's category does not match the service's category.",
);

/** D8: the order changed since the admin read it (stale `version`). Reload and try again. */
export class VersionConflictError extends AppError {
  constructor() {
    super(
      OrderErrorCode.VERSION_CONFLICT,
      HttpStatus.CONFLICT,
      'The order was changed by someone else',
      'Reload the order and try again.',
    );
  }
}

/** BR-07: an order priced after inspection needs its final price before it can be completed. */
export const PriceRequiredError = rule(
  OrderErrorCode.PRICE_REQUIRED,
  'Set the final price first',
  'This order is priced after inspection; set its final price before completing it.',
);

/** A completed or cancelled order can't change any more. */
export class OrderClosedError extends AppError {
  constructor() {
    super(
      OrderErrorCode.CLOSED,
      HttpStatus.CONFLICT,
      'This order is closed',
      'Completed and cancelled orders cannot be changed.',
    );
  }
}

/** US-21: only a completed order can be rated. */
export class OrderNotCompletedError extends AppError {
  constructor() {
    super(
      OrderErrorCode.NOT_COMPLETED,
      HttpStatus.CONFLICT,
      'This order is not completed yet',
      'An order can be rated once it is completed.',
    );
  }
}

/** US-21: one rating per order; it can't be changed. */
export class AlreadyRatedError extends AppError {
  constructor() {
    super(
      OrderErrorCode.ALREADY_RATED,
      HttpStatus.CONFLICT,
      'This order is already rated',
    );
  }
}
