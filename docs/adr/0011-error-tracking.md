# ADR-0011: Sentry for error tracking

- **Status:** Accepted
- **Date:** 2026-12-23

## Context
NFR-OBS-03 asks for error tracking. Today an unexpected error is only a log line on Render, and nobody is told about it.

Sentry's free plan has 1 user, 5,000 errors a month, 30 days of history and alerts by email ([pricing](https://sentry.io/pricing/), read on 2026-12-23). The page does not say whether signing up needs a payment card.

## Decision
- **Sentry**, free plan, with its official packages in the API and the dashboard. The mobile app comes later.
- **EU region** (Frankfurt), next to the API and the database. It can't be changed after the organization is created ([docs](https://docs.sentry.io/organization/data-storage-location/)).
- **Errors only**: no session recording and no performance tracing.
- **Only unexpected errors** (status 500 and above, and crashes). A wrong code or a refused order is normal and is not sent.
- **No personal data**: no request body, cookies, authorization header, IP address or search text. Phone numbers are masked before sending. A test proves it.
- Off when the DSN is not set, so local runs, tests and CI send nothing.

## Consequences
- Two new packages, one in each app.
- Error details go to a new outside company, so the privacy policy has to name this kind of service.
- One user only on the free plan. A team needs the paid one.
- If Sentry is down or the monthly limit is used up, the apps keep working and the logs still have the error.
