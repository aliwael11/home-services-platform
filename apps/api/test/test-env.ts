import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

/** `postgresql://u:p@host/altamayoz?x=1` → `postgresql://u:p@host/altamayoz_test?x=1` */
export function toTestDatabaseUrl(url: string): string {
  const parsed = new URL(url);
  const name = parsed.pathname.replace(/^\//, '');
  if (!name) throw new Error('DATABASE_URL has no database name');
  if (!name.endsWith('_test')) parsed.pathname = `/${name}_test`;
  return parsed.toString();
}

/**
 * Quiet, deterministic settings for e2e tests, and a separate `<name>_test`
 * database so tests never wipe development data (Sprint 1 retro action).
 * Real environment variables (e.g. in CI) still win over `.env`.
 */
export function applyTestEnv(): void {
  // Test values first: loading `.env` afterwards never overrides a variable that is already set.
  process.env.NODE_ENV ??= 'test';
  process.env.LOG_LEVEL ??= 'silent';
  // Many auth calls come from one test IP; the per-IP limit has its own test.
  process.env.AUTH_RATE_LIMIT_PER_IP ??= '1000';
  const envFile = resolve(__dirname, '../.env');
  if (existsSync(envFile)) process.loadEnvFile(envFile);
  const url = process.env.DATABASE_URL;
  if (!url)
    throw new Error('DATABASE_URL is not set (copy .env.example to .env)');
  process.env.DATABASE_URL = toTestDatabaseUrl(url);
}
