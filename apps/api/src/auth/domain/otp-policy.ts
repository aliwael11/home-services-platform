import { createHmac, randomInt, timingSafeEqual } from 'node:crypto';

/**
 * OTP rules from US-01 and ADR-0004. Pure functions and constants:
 * no NestJS, no database, so they are easy to unit test.
 */
export const OTP_POLICY = {
  length: 6,
  ttlMs: 5 * 60_000, // valid for 5 minutes
  maxAttempts: 5, // wrong codes before the number is locked
  lockMs: 15 * 60_000, // lock duration after too many wrong codes
  resendCooldownMs: 60_000, // wait between two codes for the same number
  maxRequestsPerHour: 5, // SMS cost protection per number
  keepMs: 24 * 60 * 60_000, // then the row, with its phone number, is deleted (privacy policy)
} as const;

/** 6 random digits from a cryptographically secure source (never Math.random). */
export function generateOtp(): string {
  return randomInt(0, 10 ** OTP_POLICY.length)
    .toString()
    .padStart(OTP_POLICY.length, '0');
}

/**
 * HMAC-SHA256 with a server-side secret (pepper).
 * A plain hash of 6 digits could be reversed by trying all 1,000,000 codes;
 * without the pepper, a leaked database is useless.
 * The phone is part of the message, so a code hash only matches for that number.
 */
export function hashOtp(phone: string, code: string, pepper: string): string {
  return createHmac('sha256', pepper).update(`${phone}:${code}`).digest('hex');
}

/** Constant-time comparison, so response time doesn't leak how many characters matched. */
export function otpMatches(
  phone: string,
  code: string,
  expectedHash: string,
  pepper: string,
): boolean {
  const actual = Buffer.from(hashOtp(phone, code, pepper), 'hex');
  const expected = Buffer.from(expectedHash, 'hex');
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

/** Milliseconds the client must wait before asking for another code, or 0. */
export function resendWaitMs(lastSentAt: Date | null, now: Date): number {
  if (!lastSentAt) return 0;
  const elapsed = now.getTime() - lastSentAt.getTime();
  return Math.max(0, OTP_POLICY.resendCooldownMs - elapsed);
}
