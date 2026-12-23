import {
  BrowserClient,
  defaultStackParser,
  getCurrentScope,
  globalHandlersIntegration,
  linkedErrorsIntegration,
  makeFetchTransport,
} from "@sentry/browser";
import { errorTrackingOptions, SENTRY_DSN } from "./lib/error-tracking/options";

/**
 * Runs in the browser before the page starts. The client is put together by hand: Sentry.init()
 * would also bring the code for tracing and recording to every page.
 */
if (SENTRY_DSN) {
  const client = new BrowserClient({
    ...errorTrackingOptions(),
    transport: makeFetchTransport,
    stackParser: defaultStackParser,
    integrations: [globalHandlersIntegration(), linkedErrorsIntegration()],
  });
  const scope = getCurrentScope();
  scope.setClient(client);
  scope.setTag("side", "browser");
  client.init();
}
