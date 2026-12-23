# Security review: OWASP Top 10

| Field | Value |
|---|---|
| Date | 2026-12-23, [Sprint 9](../04-sprints/sprint-09.md) ([#143](https://github.com/aliwael11/home-services-platform/issues/143), NFR-SEC-10) |
| Checklist | [OWASP Top 10:2025](https://top10.owasp.org/2025/) |
| Covers | API, dashboard, customer app, repository and CI, at `c410364` |
| How | Reading the code, automated tests, hostile requests to a local API, and a few harmless requests to staging |

This is a review by the development team. It is not a penetration test by an outside company.

## 1. Result

No finding let anyone read or change another person's data. Two findings needed a fix soon, and both are fixed.

| # | Finding | Severity | Status |
|---|---|---|---|
| F1 | The limit of 5 wrong login codes could be passed by sending guesses at the same moment: 12 together got 9 comparisons | Medium | Fixed in [#155](https://github.com/aliwael11/home-services-platform/pull/155) |
| F2 | A crafted login link could send an admin to another site after a real login | Medium | Fixed in [#155](https://github.com/aliwael11/home-services-platform/pull/155) |
| F3 | One customer could create any number of orders | Medium | Limit of 5 waiting orders (BR-09) in [#156](https://github.com/aliwael11/home-services-platform/pull/156) |
| F4 | No security headers on the API or the dashboard: another site could show the dashboard in a frame | Low | Fixed in [#155](https://github.com/aliwael11/home-services-platform/pull/155) |
| F5 | A huge `page` number answered `500` | Low | Fixed in [#155](https://github.com/aliwael11/home-services-platform/pull/155) |
| F6 | Nothing warned about vulnerable packages: Dependabot alerts were off and CI had no audit, so NFR-SEC-09 was not met | Medium | Alerts are on; weekly audit added in [#155](https://github.com/aliwael11/home-services-platform/pull/155) |
| F7 | Two high advisories (`effect`, `mysql2`) inside the Prisma command-line tool | Low here | Accepted, see § 3 |

F1 was checked again on a local API, where the database shows how many codes were compared, and has an automated test. From outside, the answers look the same before and after the fix, so staging can't prove it. F2 and F5 have automated tests. F4 was checked again on staging.

## 2. Category by category

| Category | What protects us, and how it was checked |
|---|---|
| **A01 Broken access control** | Every route needs a login unless it is marked public, and a new test reads all routes from the running API and checks who may call each. Order queries always filter by the logged-in customer. Cookies are `SameSite=Strict`. F2 was here. |
| **A02 Security misconfiguration** | The API refuses to start with demo login or console SMS in production. Errors never show internals. Unknown fields are refused. F4 was here. |
| **A03 Software supply chain** | Lock files, `npm ci` without install scripts, CI with read-only rights. F6 and F7 are here. |
| **A04 Cryptographic failures** | Admin passwords use argon2id, login codes a keyed hash, refresh tokens are stored only as hashes. The dashboard refuses a non-HTTPS API in production. The app keeps tokens in the Keychain or Keystore. |
| **A05 Injection** | All SQL is parameterized. The dashboard never inserts raw HTML. Input is validated on the server. Quotes and operators in filters did nothing. A null byte in the service search answered `500` (found on 2026-12-23, after this review); it is refused with `400` now, in every input. |
| **A06 Insecure design** | Booking and status rules live on the server, retries don't duplicate an order, two admins can't overwrite each other. F3 was here. |
| **A07 Authentication failures** | Codes expire in 5 minutes; 5 wrong tries lock for 15. Refresh tokens change on every use, and reuse ends the session. The per-IP limit can't be reset with a fake `X-Forwarded-For`, also on staging. F1 was here. |
| **A08 Data integrity** | Tokens accept HS256 only: a token with `alg: none` was refused. `main` needs green checks, for admins too. |
| **A09 Logging and alerting** | Logs carry a request ID, mask phone numbers and hide tokens. Every order change records who made it. Since Sprint 11 unexpected errors on staging reach the Product Owner by email ([error tracking](../06-operations/error-tracking.md)); production needs its own projects. |
| **A10 Exceptional conditions** | Unexpected errors become a general `500` with a request ID. Invalid dates, broken JSON, large bodies and bad ids were refused cleanly. F5 was here. |

No real secret was found in the files or in the Git history. GitHub's secret scanning and push protection are on.

## 3. Accepted, with the reason

| What | Why it is acceptable now | Look again |
|---|---|---|
| F7: `effect` and `mysql2` advisories | The tool only runs database migrations when the API starts, so no request reaches it. The project uses PostgreSQL, not MySQL. Forcing newer versions did not work with npm. `scripts/audit.mjs` lists both, so a new advisory still fails | When Prisma updates them |
| 19 moderate advisories in test and build tools | Not in the running API | With the next updates of those tools |
| Admins log in with a password only | Demo data, few accounts, lock after 5 wrong tries | Before going live |
| Parallel guesses can pass the admin limit by a few | At most 20 tries per IP in 15 minutes, against a password and not 6 digits | Before going live |
| Someone can lock a phone number or an admin for 15 minutes with wrong tries | The price of the lock; it ends on its own | If it happens |
| An access token works up to 15 minutes after logout | Short on purpose ([ADR-0004](../adr/0004-authentication.md)); a deleted account is out at once | No plan |
| The dashboard's content policy doesn't limit scripts | It needs a nonce on every page; no raw HTML is inserted | Before going live |
| The rate limit counts in memory | There is one API process | When there are two |
| Staging prints login codes in its log | Demo mode; only the owner sees the log, and production refuses it | Before going live, with the SMS provider |
