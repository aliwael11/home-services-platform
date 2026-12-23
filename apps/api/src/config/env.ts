import { z } from 'zod';
import { SAUDI_MOBILE_PATTERN, toE164 } from '../common/phone';

/**
 * Every environment variable the API reads, with its type and default.
 * The app refuses to start if this validation fails (fail fast),
 * instead of crashing later with a confusing error.
 */
export const envSchema = z.object({
  NODE_ENV: z
    .enum(['development', 'test', 'production'])
    .default('development'),
  /**
   * Where the API runs (ADR-0008). Independent of NODE_ENV: staging runs a production
   * build (`NODE_ENV=production`) but in demo mode, with `APP_ENV=staging`.
   */
  APP_ENV: z.enum(['local', 'staging', 'production']).default('local'),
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
  /**
   * Demo login on staging only: these numbers (comma-separated) get DEMO_OTP_CODE instead of
   * a random code, so the demo needs no SMS provider. All other OTP rules still apply.
   */
  DEMO_OTP_PHONES: z
    .string()
    .optional()
    .transform((v) =>
      (v ?? '')
        .split(',')
        .map((p) => p.trim())
        .filter(Boolean),
    )
    .refine(
      (phones) => phones.every((p) => SAUDI_MOBILE_PATTERN.test(p)),
      'must be Saudi mobile numbers (05XXXXXXXX or +9665XXXXXXXX), comma-separated',
    )
    .transform((phones) => phones.map(toE164)),
  DEMO_OTP_CODE: z
    .string()
    .regex(/^\d{6}$/, 'must be 6 digits')
    .optional(),
  /** Which SmsSender adapter to use. `console` only logs the code (development, staging). */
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
  /** Error tracking (ADR-0011). Unset or empty = off. */
  SENTRY_DSN: z
    .union([z.literal(''), z.url({ protocol: /^https$/ })])
    .optional()
    .transform((v) => v || undefined),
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

/**
 * The console SMS and no-op push adapters are for development and the staging demo only.
 * A production build (`NODE_ENV=production`) needs `APP_ENV=staging` to use them, and
 * `APP_ENV=production` never allows them.
 */
export function allowsDemoAdapters(
  env: Pick<Env, 'APP_ENV' | 'NODE_ENV'>,
): boolean {
  if (env.APP_ENV === 'staging') return true;
  return env.APP_ENV === 'local' && env.NODE_ENV !== 'production';
}

export function validateEnv(raw: Record<string, unknown>): Env {
  const result = envSchema
    .refine(
      (env) => env.SMS_PROVIDER !== 'console' || allowsDemoAdapters(env),
      {
        message:
          'SMS_PROVIDER=console is not allowed in production (only locally or with APP_ENV=staging)',
        path: ['SMS_PROVIDER'],
      },
    )
    .refine((env) => env.PUSH_PROVIDER !== 'noop' || allowsDemoAdapters(env), {
      message:
        'PUSH_PROVIDER=noop is not allowed in production (only locally or with APP_ENV=staging)',
      path: ['PUSH_PROVIDER'],
    })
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
        env.APP_ENV === 'staging' ||
        (env.DEMO_OTP_PHONES.length === 0 && !env.DEMO_OTP_CODE),
      {
        message:
          'DEMO_OTP_PHONES and DEMO_OTP_CODE are only allowed with APP_ENV=staging',
        path: ['DEMO_OTP_PHONES'],
      },
    )
    .refine((env) => env.DEMO_OTP_PHONES.length > 0 === !!env.DEMO_OTP_CODE, {
      message: 'DEMO_OTP_PHONES and DEMO_OTP_CODE must be set together',
      path: ['DEMO_OTP_CODE'],
    })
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
