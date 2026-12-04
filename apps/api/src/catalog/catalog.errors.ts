import { HttpStatus } from '@nestjs/common';
import { AppError, ErrorCode } from '../common/errors/app-error';

/** Stable codes for clients (docs/02-design/api-design.md §5). */
export const CatalogErrorCode = {
  SLUG_TAKEN: 'SERVICE_SLUG_TAKEN',
  NEEDS_OPTION: 'SERVICE_NEEDS_OPTION',
  HAS_ACTIVE_ORDERS: 'SERVICE_HAS_ACTIVE_ORDERS',
} as const;

export class ServiceNotFoundError extends AppError {
  constructor(what: 'Service' | 'Option' = 'Service') {
    super(ErrorCode.NOT_FOUND, HttpStatus.NOT_FOUND, `${what} not found`);
  }
}

/** Slugs are unique, deleted services included (they keep theirs for old links and orders). */
export class SlugTakenError extends AppError {
  constructor() {
    super(
      CatalogErrorCode.SLUG_TAKEN,
      HttpStatus.CONFLICT,
      'Another service already uses this slug',
      'Slugs stay reserved even after a service is deleted.',
    );
  }
}

/** A service without options can't be booked; hide it or delete it instead. */
export class NeedsOptionError extends AppError {
  constructor() {
    super(
      CatalogErrorCode.NEEDS_OPTION,
      HttpStatus.CONFLICT,
      'A service must keep at least one option',
      'Add another option first, or hide or delete the service.',
    );
  }
}

/** BR-04: open orders are served by teams of the service's category. */
export class ServiceHasActiveOrdersError extends AppError {
  constructor(count: number) {
    super(
      CatalogErrorCode.HAS_ACTIVE_ORDERS,
      HttpStatus.UNPROCESSABLE_ENTITY,
      'The service has orders in progress',
      `Finish or cancel its ${count} open order(s) before changing the category.`,
    );
  }
}
