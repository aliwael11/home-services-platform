import type { ErrorEvent, Exception } from '@sentry/node';

/*
 * What leaves our servers when something breaks (ADR-0011).
 * The dashboard has the same rules in apps/dashboard/src/lib/error-tracking/clean-event.ts.
 */

const ALLOWED_TAGS = ['requestId', 'method', 'route'];
const MAX_TEXT = 500;

/**
 * Hides what could be personal in an error message. Our own messages are English, so Arabic
 * text and anything in double quotes come from a person or from the database.
 */
export function maskText(text: string): string {
  return text
    .replace(/"[^"]*"/g, '"…"')
    .replace(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, '[email]')
    .replace(/[\w-]{10,}\.[\w-]{10,}\.[\w-]+/g, '[token]')
    .replace(/[\u0600-\u06ff]+([\s،]+[\u0600-\u06ff]+)*/g, '[text]')
    .replace(/\+?\d(?:[ -]?\d){5,}/g, '[number]')
    .slice(0, MAX_TEXT);
}

/** Prisma prints the whole query, with its values, before the problem in the last line. */
function messageOf({ type, value }: Exception): string {
  const text = value ?? '';
  if (!type?.startsWith('PrismaClient')) return maskText(text);
  return maskText(text.trim().split('\n').at(-1) ?? '');
}

/**
 * Builds a new event from a list of allowed fields, instead of removing the bad ones, so a
 * field that a later version of Sentry adds is never sent by accident.
 */
export function cleanEvent(event: ErrorEvent): ErrorEvent {
  return {
    type: undefined,
    event_id: event.event_id,
    timestamp: event.timestamp,
    platform: event.platform,
    level: event.level,
    environment: event.environment,
    release: event.release,
    sdk: event.sdk,
    tags: Object.fromEntries(
      Object.entries(event.tags ?? {}).filter(([k]) =>
        ALLOWED_TAGS.includes(k),
      ),
    ),
    message: event.message && maskText(event.message),
    exception: event.exception && {
      values: event.exception.values?.map((e) => ({
        type: e.type,
        value: messageOf(e),
        mechanism: e.mechanism && {
          type: e.mechanism.type,
          handled: e.mechanism.handled,
        },
        stacktrace: e.stacktrace && {
          frames: e.stacktrace.frames?.map((f) => ({
            filename: f.filename,
            module: f.module,
            function: f.function,
            lineno: f.lineno,
            colno: f.colno,
            in_app: f.in_app,
            // Lines of our own source code, which is public.
            pre_context: f.pre_context,
            context_line: f.context_line,
            post_context: f.post_context,
          })),
        },
      })),
    },
  };
}

/**
 * Lets the same error through once in ten minutes. When the database is down every request
 * fails, and the free plan has 5,000 errors a month.
 */
export function createThrottle(
  now: () => number = Date.now,
  windowMs = 10 * 60_000,
): (event: ErrorEvent) => boolean {
  const lastSent = new Map<string, number>();
  return (event) => {
    const time = now();
    for (const [key, sentAt] of lastSent) {
      if (time - sentAt >= windowMs) lastSent.delete(key);
    }
    const error = event.exception?.values?.at(-1);
    const key = [error?.type, error?.value, event.tags?.route].join('|');
    if (lastSent.has(key)) return false;
    lastSent.set(key, time);
    return true;
  };
}
