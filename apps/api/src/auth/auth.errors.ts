import { HttpStatus } from '@nestjs/common';
import { AppError, ErrorCode } from '../common/errors/app-error';

const retryAfter = (ms: number) => ({
  'Retry-After': String(Math.max(1, Math.ceil(ms / 1000))),
});

export class InvalidOtpError extends AppError {
  constructor() {
    super(
      'AUTH_INVALID_OTP',
      HttpStatus.UNAUTHORIZED,
      'Invalid or expired code',
    );
  }
}

export class OtpLockedError extends AppError {
  constructor(waitMs: number) {
    super(
      'AUTH_ACCOUNT_LOCKED',
      HttpStatus.TOO_MANY_REQUESTS,
      'Too many failed attempts',
      'This number is temporarily locked. Try again later.',
      retryAfter(waitMs),
    );
  }
}

export class OtpRateLimitedError extends AppError {
  constructor(waitMs: number) {
    super(
      ErrorCode.RATE_LIMITED,
      HttpStatus.TOO_MANY_REQUESTS,
      'Too many requests',
      'Please wait before requesting another code.',
      retryAfter(waitMs),
    );
  }
}

export class AccountDisabledError extends AppError {
  constructor() {
    super('AUTH_ACCOUNT_DISABLED', HttpStatus.FORBIDDEN, 'Account disabled');
  }
}

export class InvalidRefreshTokenError extends AppError {
  constructor() {
    super(
      'AUTH_INVALID_REFRESH_TOKEN',
      HttpStatus.UNAUTHORIZED,
      'Invalid refresh token',
      'Log in again.',
    );
  }
}

export class AccessTokenExpiredError extends AppError {
  constructor() {
    super(
      'AUTH_TOKEN_EXPIRED',
      HttpStatus.UNAUTHORIZED,
      'Access token expired',
    );
  }
}

export class UnauthenticatedError extends AppError {
  constructor() {
    super(ErrorCode.UNAUTHORIZED, HttpStatus.UNAUTHORIZED, 'Unauthorized');
  }
}
