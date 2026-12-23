# Non-Functional Requirements (NFRs) — AL TAMAYOZ

Functional requirements describe **what** the system does. NFRs describe **how well** it must do it.
Each NFR has an ID and a measurable target so it can be verified.

## 1. Security

| ID | Requirement |
|---|---|
| NFR-SEC-01 | All traffic uses HTTPS (TLS 1.2+). |
| NFR-SEC-02 | Authentication uses short-lived JWT access tokens (15 min) + rotating refresh tokens (30 days), stored securely on device (Keychain / Keystore). |
| NFR-SEC-03 | Admin passwords are hashed with **argon2id**; never stored or logged in plain text. |
| NFR-SEC-04 | Role-based access control: `CUSTOMER`, `ADMIN`. Every endpoint declares which roles may call it. |
| NFR-SEC-05 | Customers can only access their own data (ownership check on every request). |
| NFR-SEC-06 | Rate limiting on auth endpoints (OTP request, OTP verify, admin login). |
| NFR-SEC-07 | All input validated on the server (DTO validation); client validation is for UX only. |
| NFR-SEC-08 | Secrets are provided via environment variables; `.env` files are never committed. |
| NFR-SEC-09 | Dependencies scanned automatically (Dependabot / `npm audit`) in CI. |
| NFR-SEC-10 | OWASP Top 10 reviewed before release. |

## 2. Privacy & Compliance

| ID | Requirement |
|---|---|
| NFR-PRV-01 | Personal data (name, phone, address, location) is processed according to the Saudi **PDPL**. |
| NFR-PRV-02 | Phone numbers are masked in logs (e.g. `05XXXXX567`). What an admin searches for is not logged. |
| NFR-PRV-03 | A customer can request account deletion; personal data is anonymized while order records are kept for accounting. |
| NFR-PRV-04 | The app shows a privacy policy before first login. |

## 3. Performance

| ID | Requirement |
|---|---|
| NFR-PERF-01 | API p95 response time < **300 ms** for read endpoints, < **500 ms** for writes, under normal load. |
| NFR-PERF-02 | Customer app cold start < 3 s on a mid-range Android device. |
| NFR-PERF-03 | Admin order list loads < 1 s for 50 rows (server-side pagination). |
| NFR-PERF-04 | Catalog responses are cacheable (HTTP caching / ETag). |

## 4. Reliability & Availability

| ID | Requirement |
|---|---|
| NFR-REL-01 | Target availability 99.5% per month. |
| NFR-REL-02 | Order creation is **idempotent** (client sends an `Idempotency-Key` header) to prevent duplicates on retry. |
| NFR-REL-03 | Database backed up daily; restore tested before release. |
| NFR-REL-04 | Order status transitions are validated in one place (domain layer) and recorded in an audit history. |

## 5. Usability & Localization

| ID | Requirement |
|---|---|
| NFR-UX-01 | **Arabic is the primary language** with full RTL layout; English supported and switchable in-app. |
| NFR-UX-02 | All user-facing text comes from translation files — no hard-coded strings. |
| NFR-UX-03 | Dates displayed in Gregorian calendar; times in 12-hour format with ص/م. |
| NFR-UX-04 | Accessibility: tap targets ≥ 44pt, sufficient color contrast (WCAG AA), screen-reader labels on icons. |
| NFR-UX-05 | Dashboard supports light and dark mode. |

## 6. Compatibility

| ID | Requirement |
|---|---|
| NFR-CMP-01 | Mobile: iOS 15+ and Android 8.0 (API 26)+. |
| NFR-CMP-02 | Dashboard: latest two versions of Chrome, Edge, Safari, Firefox; usable from 1024px width. |

## 7. Maintainability & Quality

| ID | Requirement |
|---|---|
| NFR-MNT-01 | Monorepo with consistent tooling; one command to run everything locally (`docker compose up`). |
| NFR-MNT-02 | Backend unit test coverage ≥ **80%** on domain/service layer; critical flows covered by integration tests. |
| NFR-MNT-03 | Linting, formatting and type checks enforced in CI; PRs cannot merge if CI fails. |
| NFR-MNT-04 | API documented with OpenAPI (Swagger UI available in non-production environments). |
| NFR-MNT-05 | Conventional Commits and Semantic Versioning; CHANGELOG generated from commits. |
| NFR-MNT-06 | Significant technical decisions recorded as ADRs in `docs/adr/`. |

## 8. Observability

| ID | Requirement |
|---|---|
| NFR-OBS-01 | Structured JSON logs with a request ID propagated through each request. |
| NFR-OBS-02 | Health check endpoint (`/health`) for deployment and monitoring. |
| NFR-OBS-03 | Errors reported to an error-tracking service (e.g. Sentry) in staging/production. |
