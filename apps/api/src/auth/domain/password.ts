import { hash, verify } from '@node-rs/argon2';
import type { Algorithm } from '@node-rs/argon2';

/** `Algorithm.Argon2id`; the library exports it as a const enum, which isolatedModules can't read. */
const ARGON2ID = 2 as Algorithm;

/**
 * Admin passwords (NFR-SEC-03): argon2id with the OWASP-recommended minimum
 * (19 MiB memory, 2 iterations, 1 thread). The salt is random and stored inside the hash string.
 */
const OPTIONS = {
  algorithm: ARGON2ID,
  memoryCost: 19_456,
  timeCost: 2,
  parallelism: 1,
};

export const ADMIN_LOGIN_POLICY = {
  maxFailedAttempts: 5,
  lockMs: 15 * 60_000,
} as const;

export function hashPassword(password: string): Promise<string> {
  return hash(password, OPTIONS);
}

export async function verifyPassword(
  passwordHash: string,
  password: string,
): Promise<boolean> {
  try {
    return await verify(passwordHash, password);
  } catch {
    return false; // malformed hash
  }
}
