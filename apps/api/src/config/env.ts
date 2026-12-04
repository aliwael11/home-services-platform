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
  /** Which PushSender adapter to use (US-20). `noop` only logs the message (development, tests). */
  PUSH_PROVIDER: z.enum(['noop', 'fcm']).default('noop'),
  /** Firebase service account, needed when PUSH_PROVIDER=fcm (FCM HTTP v1). */
  FCM_PROJECT_ID: z.string().min(1).optional(),
  FCM_CLIENT_EMAIL: z.email().optional(),
  /** PEM private key; `\n` escapes are turned into new lines, as env files can't hold them. */
  FCM_PRIVATE_KEY: z
    .string()
    .min(1)
    .optional()
    .transform((v) => v?.replace(/\\n/g, '\n')),
  /** Per-IP limit for each auth endpoint, per 15 minutes (NFR-SEC-06). */
  AUTH_RATE_LIMIT_PER_IP: z.coerce.number().int().positive().default(20),
  /**
   * Which proxies may tell us the client IP in `X-Forwarded-For` (Express `trust proxy`).
   * Unset = trust nobody (direct connections). `loopback` = the dashboard on the same host.
   * A number = hops in front of the API (e.g. `1` behind one load balancer).
   * `true` is refused: it would let any client fake its IP and skip the rate limit.
   */
  /** Working hours for booking slots, Asia/Riyadh (PRD Q5: 8 AM – 8 PM, 2-hour slots). */
  SLOTS_START_HOUR: z.coerce.number().int().min(0).max(23).default(8),
  SLOTS_END_HOUR: z.coerce.number().int().min(1).max(24).default(20),
  SLOT_LENGTH_HOURS: z.coerce.number().int().min(1).max(12).default(2),
  TRUST_PROXY: z
    .string()
    .optional()
    .refine((v) => v !== 'true', 'use a hop count or an address, not true')
    .transform((v): number | string | false => {
      if (!v || v === 'false' || v === '0') return false;
      return /^\d+$/.test(v) ? Number(v) : v;
    }),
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
    .refine(
      (env) => env.NODE_ENV !== 'production' || env.PUSH_PROVIDER !== 'noop',
      {
        message: 'PUSH_PROVIDER=noop is not allowed in production',
        path: ['PUSH_PROVIDER'],
      },
    )
    .refine(
      (env) =>
        env.PUSH_PROVIDER !== 'fcm' ||
        (!!env.FCM_PROJECT_ID &&
          !!env.FCM_CLIENT_EMAIL &&
          !!env.FCM_PRIVATE_KEY),
      {
        message:
          'PUSH_PROVIDER=fcm needs FCM_PROJECT_ID, FCM_CLIENT_EMAIL and FCM_PRIVATE_KEY',
        path: ['PUSH_PROVIDER'],
      },
    )
    .refine(
      (env) =>
        env.SLOTS_START_HOUR + env.SLOT_LENGTH_HOURS <= env.SLOTS_END_HOUR,
      {
        message: 'working hours must fit at least one slot',
        path: ['SLOTS_END_HOUR'],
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
