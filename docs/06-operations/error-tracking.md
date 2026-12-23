# Error tracking

Unexpected errors in the API and the dashboard go to [Sentry](https://sentry.io), which emails us. The reasons are in [ADR-0011](../adr/0011-error-tracking.md).

## What is reported

| From | What | Code |
|---|---|---|
| API | Every answer with status 500 or above, a failed database check, and crashes | [`apps/api/src/common/error-tracking`](../../apps/api/src/common/error-tracking) |
| Dashboard server | Every page or action that fails | [`instrumentation.ts`](../../apps/dashboard/src/instrumentation.ts) |
| Dashboard in the browser | Every script error | [`instrumentation-client.ts`](../../apps/dashboard/src/instrumentation-client.ts) |

A wrong code, a refused order or a page that doesn't exist is normal, and is not reported.

**What an error holds:** its type and message, the lines of our code it went through, the route's pattern (`/orders/:id`), the version, and the **request ID**. Search the logs in Render for that ID to see the whole request.

**What it never holds:** names, phone numbers, addresses, request bodies, cookies, tokens or IP addresses. Only fields on a fixed list are sent, and numbers, emails, Arabic text and quoted text in messages are masked. Tests read what would be sent and check it.

The same error is sent once in ten minutes by each running copy, so the count in Sentry is lower than the real one.

## Setup (once, by the Product Owner)

1. Create a free account and organization at [sentry.io/signup](https://sentry.io/signup/). For **Data storage location** choose **European Union**: it can't be changed later.
2. Create two projects: `altamayoz-api` (platform **Node.js**) and `altamayoz-dashboard` (platform **Browser JavaScript**), with an alert for each new issue.
3. In **Settings → Security & Privacy**, turn on **Prevent Storing of IP Addresses**.
4. Copy each project's **DSN** (Settings → Projects → the project → Client Keys):

| Project | Where | Variable |
|---|---|---|
| `altamayoz-api` | Render → the API → Environment | `SENTRY_DSN` |
| `altamayoz-dashboard` | Vercel → the project → Settings → Environment Variables (Production), then redeploy | `NEXT_PUBLIC_SENTRY_DSN` |

A DSN can only send errors, not read them. The dashboard's is visible in the browser by design. Without a DSN, error tracking is off.

## Limits
- Free plan: 5,000 errors a month, 30 days of history, one user.
- The dashboard's code is compressed when it is built, so its errors show short names and no source lines. The request ID and the route are the way in.
- Errors while the API starts (a wrong setting, a failed migration) are not reported: Render emails about a failed deploy.
- The mobile app is not connected yet.
