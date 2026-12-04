import { HttpStatus } from '@nestjs/common';
import { AppError, ErrorCode } from '../common/errors/app-error';

/** Stable codes for clients (docs/02-design/api-design.md §5). */
export const TeamErrorCode = {
  NAME_TAKEN: 'TEAM_NAME_TAKEN',
  HAS_ACTIVE_ORDERS: 'TEAM_HAS_ACTIVE_ORDERS',
} as const;

export class TeamNotFoundError extends AppError {
  constructor() {
    super(ErrorCode.NOT_FOUND, HttpStatus.NOT_FOUND, 'Team not found');
  }
}

/** Names must be unique, so the assign dropdown never shows two teams the same. */
export class TeamNameTakenError extends AppError {
  constructor() {
    super(
      TeamErrorCode.NAME_TAKEN,
      HttpStatus.CONFLICT,
      'A team with this name already exists',
    );
  }
}

/** Changing the category would break BR-04 for orders the team is still working on. */
export class TeamHasActiveOrdersError extends AppError {
  constructor(count: number) {
    super(
      TeamErrorCode.HAS_ACTIVE_ORDERS,
      HttpStatus.UNPROCESSABLE_ENTITY,
      'The team has orders in progress',
      `Finish or re-assign its ${count} active order(s) before changing the category.`,
    );
  }
}
