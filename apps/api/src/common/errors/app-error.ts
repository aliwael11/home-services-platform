import { HttpStatus } from '@nestjs/common';

/** Stable, machine-readable error codes. Clients translate by code. See docs/02-design/api-design.md §5. */
export const ErrorCode = {
  VALIDATION_FAILED: 'VALIDATION_FAILED',
  MALFORMED_REQUEST: 'MALFORMED_REQUEST',
  UNAUTHORIZED: 'UNAUTHORIZED',
  FORBIDDEN: 'FORBIDDEN',
  NOT_FOUND: 'NOT_FOUND',
  CONFLICT: 'CONFLICT',
  RATE_LIMITED: 'RATE_LIMITED',
  INTERNAL_ERROR: 'INTERNAL_ERROR',
} as const;

/** Feature modules add their own codes (e.g. AUTH_INVALID_OTP) next to their errors. */
export type ErrorCode = string;

export interface FieldError {
  field: string;
  code: string;
  message?: string;
}

/**
 * Base class for errors the API raises on purpose.
 * Services throw these; they never build HTTP responses themselves.
 */
export class AppError extends Error {
  constructor(
    readonly code: ErrorCode,
    readonly status: HttpStatus,
    readonly title: string,
    readonly detail?: string,
    readonly headers: Record<string, string> = {},
  ) {
    super(detail ?? title);
    this.name = new.target.name;
  }
}

export class ValidationFailedError extends AppError {
  constructor(readonly errors: FieldError[]) {
    super(
      ErrorCode.VALIDATION_FAILED,
      HttpStatus.BAD_REQUEST,
      'Validation failed',
    );
  }
}
