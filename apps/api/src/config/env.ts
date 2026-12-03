import { z } from 'zod';

/**
 * Every environment variable the API reads, with its type and default.
 * The app refuses to start if this validation fails (fail fast),
 * instead of crashing later with a confusing error.
 */
export const envSchema = z.object({
  NODE_ENV: z
    .enum(['development', 'test', 'production'])
    .default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  LOG_LEVEL: z
    .enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'])
    .default('info'),
  DATABASE_URL: z
    .string()
    .regex(/^postgres(ql)?:\/\//, 'must be a postgresql:// URL'),
  /** Signs access tokens (HS256). At least 32 random characters. */
  JWT_SECRET: z.string().min(32),
  /** Secret key for hashing OTP codes, so a leaked database can't be brute-forced offline. */
  OTP_PEPPER: z.string().min(32),
  /** Which SmsSender adapter to use. `console` only logs the code (development). */
  SMS_PROVIDER: z.enum(['console']).default('console'),
  /** Per-IP limit for each auth endpoint, per 15 minutes (NFR-SEC-06). */
  AUTH_RATE_LIMIT_PER_IP: z.coerce.number().int().positive().default(20),
});

export type Env = z.infer<typeof envSchema>;

export function validateEnv(raw: Record<string, unknown>): Env {
  const result = envSchema
    .refine(
      (env) => env.NODE_ENV !== 'production' || env.SMS_PROVIDER !== 'console',
      {
        message: 'SMS_PROVIDER=console is not allowed in production',
        path: ['SMS_PROVIDER'],
      },
    )
    .safeParse(raw);
  if (!result.success) {
    throw new Error(
      `Invalid environment configuration:\n${z.prettifyError(result.error)}`,
    );
  }
  return result.data;
}
