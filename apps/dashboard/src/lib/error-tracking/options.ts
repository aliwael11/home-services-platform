import type { ErrorEvent } from "@sentry/browser";
import { cleanEvent, createThrottle } from "./clean-event";

/**
 * Public by design: it can only send errors, not read them. Unset = error tracking is off, so
 * local runs, tests and CI send nothing. The value is fixed when the dashboard is built.
 */
export const SENTRY_DSN = process.env.NEXT_PUBLIC_SENTRY_DSN;

/** Errors only, for the server and the browser: no tracing, no recording, no request data (ADR-0011). */
export function errorTrackingOptions() {
  const isNew = createThrottle();
  return {
    dsn: SENTRY_DSN,
    environment: process.env.NEXT_PUBLIC_APP_ENV || "staging",
    // The commit. Vercel sets it, and the browser can read it because of the prefix.
    release: process.env.NEXT_PUBLIC_VERCEL_GIT_COMMIT_SHA,
    maxBreadcrumbs: 0,
    dataCollection: {
      userInfo: false,
      cookies: false,
      httpHeaders: false,
      httpBodies: [],
      urlQueryParams: false,
      databaseQueryData: false,
      stackFrameVariables: false,
    },
    beforeSend: (event: ErrorEvent) => {
      const clean = cleanEvent(event);
      return isNew(clean) ? clean : null;
    },
  };
}
