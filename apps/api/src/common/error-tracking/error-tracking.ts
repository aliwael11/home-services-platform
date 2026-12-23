import * as Sentry from '@sentry/node';
import { cleanEvent, createThrottle } from './clean-event';

interface Options {
  /** Unset = error tracking is off: local runs, tests and CI send nothing. */
  dsn?: string;
  environment: string;
  release?: string;
  /** Tests read what would be sent. */
  transport?: Sentry.NodeOptions['transport'];
}

/** Starts Sentry for errors only: no tracing, no sessions, no request data (ADR-0011). */
export function startErrorTracking(options: Options): void {
  if (!options.dsn) return;
  const isNew = createThrottle();
  Sentry.init({
    dsn: options.dsn,
    environment: options.environment,
    release: options.release,
    transport: options.transport,
    // The default ones also read requests, cookies, queries and console output.
    defaultIntegrations: false,
    integrations: [
      Sentry.linkedErrorsIntegration(),
      Sentry.contextLinesIntegration(),
      Sentry.onUncaughtExceptionIntegration(),
      // "strict": the process still stops, as it does without Sentry.
      Sentry.onUnhandledRejectionIntegration({ mode: 'strict' }),
    ],
    enableOpenTelemetrySetup: false,
    enableRuntimeChannelInjection: false,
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
    beforeSend: (event) => {
      const clean = cleanEvent(event);
      return isNew(clean) ? clean : null;
    },
  });
}

/** Reports an error nobody expected. Does nothing when error tracking is off. */
export function reportError(
  error: unknown,
  tags: { requestId?: string; method?: string; route?: string } = {},
): void {
  Sentry.captureException(error, { tags });
}
