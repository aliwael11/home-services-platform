# Going live: what production needs

Release 1.0 runs as a **staging demo** ([ADR-0008](../adr/0008-staging-hosting.md)): free hosting, a fixed OTP code for two demo numbers, and no real push. This checklist is what a real launch for customers in Asir needs on top of that. Nothing here was built or paid for in 1.0; items done since then are marked ☑.

Each item says **why** and **how we know it is done**. The API already refuses to start with `APP_ENV=production` while a demo setting is left on (console SMS, no-op push, demo OTP), so a forgotten item fails loudly instead of silently.

## 1. Accounts and money

| | Item | Done when |
|---|---|---|
| ☐ | **Apple Developer Program** (paid, yearly) | The app is signed by the company's team; TestFlight works |
| ☐ | **Google Play Console** (one-time fee) | An internal testing track exists |
| ☐ | **SMS provider** with a Saudi sender ID registered with CST (for example Unifonic, Taqnyat or Msegat) | A code reaches a real Saudi number within 30 s |
| ☐ | **Firebase project** for push (FCM, free) | Service account created for the API |
| ☐ | **Paid hosting** for the API and the database (no sleeping, with backups), in or near the region | See § 4 |

## 2. API settings

| | Item | Done when |
|---|---|---|
| ☐ | `APP_ENV=production` | The API starts; `/api/v1/health` returns `200` |
| ☐ | **SMS adapter**: write an `SmsSender` for the chosen provider (the port is in `apps/api/src/auth/sms/`), add its name to `SMS_PROVIDER` in `apps/api/src/config/env.ts` | Unit test with the provider mocked; one real code received |
| ☐ | **Push**: `PUSH_PROVIDER=fcm`, `FCM_PROJECT_ID`, `FCM_CLIENT_EMAIL`, `FCM_PRIVATE_KEY` (the `FcmPushSender` already exists) | A status change reaches a real iPhone and a real Android phone |
| ☐ | No `DEMO_OTP_PHONES` / `DEMO_OTP_CODE` | The API refuses them with `APP_ENV=production` (tested in `env.spec.ts`) |
| ☐ | New `JWT_SECRET` and `OTP_PEPPER` (never the staging ones), kept in the host's secret store | Rotating them logs everyone out, as expected |
| ☐ | `TRUST_PROXY` set to the real number of proxies | The per-IP OTP limit counts real client IPs (TP-83) |
| ☐ | Admin login limit counts each admin, not the dashboard server (see the note in [staging-setup.md](staging-setup.md#notes)) | Two admins on different networks are limited separately |

## 3. Mobile apps

| | Item | Done when |
|---|---|---|
| ☐ | **iOS push**: APNs key uploaded to Firebase; `aps-environment` set to `production` in `Runner.entitlements` for release builds | A push arrives on a TestFlight build |
| ☐ | The simulator stand-in token (`sim-…` in `PushBridge.swift`) only compiles for the simulator (`#if targetEnvironment(simulator)`) | Already true; check it stays so |
| ☐ | **Android**: install the Android SDK, build, and test (not tested in 1.0) | The test plan passes on an Android 8+ device (NFR-CMP-01) |
| ☐ | **Android push**: the push bridge is iOS-only today; add the Android side (FCM) | A push arrives and opens the order |
| ☐ | `API_BASE_URL` points to the production API (`--dart-define`) | Release build talks to production only |
| ☐ | App icons, store screenshots, store listing in Arabic and English, age rating | Both stores accept the listing |
| ☐ | Cold start on a mid-range Android phone (NFR-PERF-02) | Measured and recorded |

## 4. Data and operations

| | Item | Done when |
|---|---|---|
| ☐ | **Backups**: daily, kept 30 days, and one restore actually tried (NFR-REL-03). Staging has them since [Sprint 11](backups.md); production needs the paid host's own, and a record of deleted accounts that survives losing the database | A restore into a scratch database works |
| ☐ | **Availability**: a plan with an SLA, no sleeping (NFR-REL-01, 99.5 %) | Uptime monitor on `/api/v1/health` alerts someone |
| ☐ | **Error tracking** for API, dashboard and app (NFR-OBS-03). The API and dashboard are ready ([how](error-tracking.md)): production needs its own projects, and `NEXT_PUBLIC_APP_ENV=production` in the dashboard. The app is not connected | A thrown test error shows up with the request ID |
| ☐ | Logs kept and searchable (JSON already, with `X-Request-Id`), with a retention period. Check that the hosts' own request logs don't keep the dashboard's search text (`/orders?q=`), which is often a phone number | One request can be followed across log lines |
| ☐ | **Load test** for p95 under load (NFR-PERF-01). Passed on [one local machine](../05-testing/load-test.md); repeat it on the real hosting | Numbers recorded against the target |
| ☑ | HTTP caching for the catalog (NFR-PERF-04). Done in [Sprint 9](../04-sprints/sprint-09.md); the app does not use it yet | Catalog responses carry cache headers |
| ☐ | CD to production only from a tag or a manual approval (staging stays automatic) | A release is a deliberate step |

## 5. Security and privacy

| | Item | Done when |
|---|---|---|
| ☑ | **OWASP Top 10 review** (NFR-SEC-10). Done in [Sprint 9](../05-testing/security-review.md); repeat it after big changes | Written review with findings fixed or accepted |
| ☐ | **Admin login**: a second factor, and a content policy that limits scripts ([why](../05-testing/security-review.md#3-accepted-with-the-reason)) | An admin password alone is not enough to log in |
| ☐ | **Privacy policy** (NFR-PRV-04): the page and a [draft](legal-texts.md) are in the app; its open questions need answers, then remove the draft note | Lawyer-approved text in the app and on the stores |
| ☑ | **Account deletion** (NFR-PRV-03): personal data anonymized, orders kept for accounting. Done in [Sprint 7](../04-sprints/sprint-07.md) | Endpoint, app screen, and an e2e test |
| ☐ | Terms of use: same as above | Linked from the login screen and the stores |
| ☐ | **First admin**: the container seeds only on staging, so production needs a deliberate way to create the first admin (a one-off command) | Real admin accounts only, with strong passwords |

## 6. Product decisions still open

| Item | Where |
|---|---|
| Online payment (US-08) | Backlog [#15](https://github.com/aliwael11/home-services-platform/issues/15): needs a payment gateway |
| Map pin for the address (US-07) | Done for iPhone in Sprint 10. Android needs its own map: [#147](https://github.com/aliwael11/home-services-platform/issues/147) |
| English dashboard | Arabic-only for 1.0 (Sprint 4 decision) |
