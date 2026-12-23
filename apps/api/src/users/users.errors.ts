import { HttpStatus } from '@nestjs/common';
import { AppError } from '../common/errors/app-error';

/** US-23: the team still needs the customer's name, phone and address. */
export class AccountHasOpenOrdersError extends AppError {
  constructor() {
    super(
      'ACCOUNT_HAS_OPEN_ORDERS',
      HttpStatus.CONFLICT,
      'This account has an open order',
      'Cancel the order or wait until it is completed, then delete the account.',
    );
  }
}
