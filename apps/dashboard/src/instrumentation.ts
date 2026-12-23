import * as Sentry from "@sentry/node";
import type { Instrumentation } from "next";
import { errorTrackingOptions, SENTRY_DSN } from "./lib/error-tracking/options";

/** Next.js runs this once when the server starts. */
export function register() {
  if (!SENTRY_DSN || process.env.NEXT_RUNTIME !== "nodejs") return;
  Sentry.init({
    ...errorTrackingOptions(),
    // The default ones also read requests, cookies, queries and console output.
    defaultIntegrations: false,
    release: process.env.VERCEL_GIT_COMMIT_SHA,
    enableOpenTelemetrySetup: false,
    enableRuntimeChannelInjection: false,
  });
}

/** Next.js calls this for every error on the server that no code handled. */
export const onRequestError: Instrumentation.onRequestError = async (error, request, context) => {
  if (!SENTRY_DSN) return;
  const { digest, requestId } = error as { digest?: string; requestId?: string };
  Sentry.captureException(error, {
    // The route's pattern (/orders/[id]), not the address that was opened.
    tags: { side: "server", method: request.method, route: context.routePath, digest, requestId },
  });
  // On Vercel the server can stop right after the response.
  await Sentry.flush(2000);
};
