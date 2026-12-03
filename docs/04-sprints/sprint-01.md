# Sprint 1 — Authentication

| Field | Value |
|---|---|
| Dates | 2026-12-04 → 2026-12-17 (2 weeks) |
| Milestone | [Sprint 1 — Authentication](https://github.com/aliwael11/home-services-platform/milestone/1) |
| Board | [AL TAMAYOZ — Release 1.0](https://github.com/users/aliwael11/projects/2) |

## Sprint goal
> A customer can log in with phone + OTP, complete their profile and log out. An admin can log in with email + password. All of it is secured, tested and documented.

## Committed scope

| Story | Title | Points |
|---|---|---|
| [US-01](https://github.com/aliwael11/home-services-platform/issues/6) | Log in with phone number (OTP) | 5 |
| [US-02](https://github.com/aliwael11/home-services-platform/issues/7) | Complete my profile | 2 |
| [US-03](https://github.com/aliwael11/home-services-platform/issues/9) | Log out | 1 |
| [US-12](https://github.com/aliwael11/home-services-platform/issues/20) | Admin login | 3 |
| | **Total** | **11** |

Plus one technical task with no story points: **API foundation** (config, database access, error format, logging, health check). Every story depends on it, so it goes first.

## Task breakdown

Stories are split into tasks per app. The API goes first so the clients build against a working, tested contract.

### API foundation (technical task)
- [x] Config from environment variables, validated at startup
- [x] Prisma + PostgreSQL connection, migrations folder
- [x] Global prefix `/api/v1`, `ValidationPipe` (`whitelist`, `forbidNonWhitelisted`)
- [x] Errors as RFC 9457 Problem Details with stable `code`s
- [x] Structured JSON logs (pino) with request ID; phone numbers masked
- [x] `GET /health` (checks the database)
- [x] CI: PostgreSQL service + e2e tests

### US-01 · OTP login
- [x] API: `users`, `otp_codes`, `refresh_tokens` tables (migration)
- [x] API: `SmsSender` port + `ConsoleSmsSender` adapter
- [x] API: `POST /auth/otp/request` (validation, 60 s cooldown, per-IP limit)
- [x] API: `POST /auth/otp/verify` (5 min expiry, 5 attempts → 15 min block, auto-create account)
- [x] API: JWT access token + rotating refresh token, `POST /auth/refresh` with reuse detection
- [x] MOB: phone screen (M2) and OTP screen (M3)

### US-02 · Profile
- [x] API: `GET /me`, `PATCH /me`
- [x] MOB: name entry after first login, "My Account" screen

### US-03 · Logout
- [x] API: `POST /auth/logout` revokes the refresh token family
- [x] MOB: logout button, clear secure storage

### US-12 · Admin login
- [x] API: argon2id hashing, `POST /admin/auth/login`, lock after 5 failures
- [x] API: `RolesGuard`: customer tokens get `403` on `/admin/*`
- [x] API: seed script creates the first admin from env variables
- [x] WEB: login page (D1), refresh token in an `HttpOnly` cookie

## Risks
| Risk | Mitigation |
|---|---|
| No SMS provider chosen yet (PRD Q3) | `SmsSender` port; dev adapter logs the code. Provider adapter added when chosen. |
| First time using Prisma 7 driver adapters | Spike it in the foundation task before building features on it. |

## Sprint review

**Goal met.** All 4 stories (11 points) and the API foundation are done, merged to `main` and closed. The work finished on 2026-12-03, before the planned window, so the dates above show the plan, not the actual time.

### What was delivered
| Area | Pull requests | Tests |
|---|---|---|
| API foundation | [#39](https://github.com/aliwael11/home-services-platform/pull/39) | |
| API: OTP login, sessions | [#40](https://github.com/aliwael11/home-services-platform/pull/40) | |
| API: profile, logout | [#41](https://github.com/aliwael11/home-services-platform/pull/41) | |
| API: admin login, roles | [#42](https://github.com/aliwael11/home-services-platform/pull/42) | API total: 28 unit + 48 e2e (real PostgreSQL in CI) |
| Mobile foundation | [#43](https://github.com/aliwael11/home-services-platform/pull/43) | |
| Mobile: login, OTP, profile, account | [#44](https://github.com/aliwael11/home-services-platform/pull/44) | Mobile total: 20 (unit + widget flows) |
| Dashboard: admin login (D1) | [#45](https://github.com/aliwael11/home-services-platform/pull/45) | Dashboard total: 19 (Vitest) |

### Demo (done by hand against the local API)
- **Mobile, iOS simulator:** new customer → code from the console SMS → enters name → home → switches to English (saved on the profile) → logs out → logs in again and goes straight home in English.
- **Dashboard, browser:** no session → login page; wrong password → generic error; right password → dashboard; tokens not readable by page JavaScript; logout revokes the session on the API.
- **Security checks:** reused refresh token kills the session; customer tokens get `403` on `/admin/*`; 5 wrong codes or passwords lock for 15 minutes; console SMS adapter refuses to start in production.

### Not done / moved
Nothing from the committed scope. Known gaps are listed in each PR and carried into the actions below.

## Retrospective

### What went well
- **API first, then clients.** The mobile app and the dashboard were built against an API that was already tested, so client work found UI bugs, not contract bugs.
- **Testing by hand on top of automated tests paid off.** The simulator and browser runs found 6 problems that all tests missed: the language sheet under the nav bar, the status bar colour, three layout issues in RTL, and a redirect loop on refused tokens.
- **Small PRs with green CI** (7 feature PRs, each one reviewable on its own).

### What didn't go well
- **Stacked PR + squash merge.** #44 was built on top of #43; after the squash merge it had to be rebased with `git rebase --onto`. Next time: wait for the base PR to merge, or plan for that rebase.
- **e2e tests wipe the local database**, including the seeded admin, which confused the first dashboard login.
- **Riverpod 3 retries failed providers automatically**, which hid the "retry" button on the splash screen until it was turned off. New library major versions need their changelog read first.

### Actions for Sprint 2
| Action | Why |
|---|---|
| Run e2e tests on a separate `altamayoz_test` database | Stop wiping local dev data |
| Bundle the Arabic font in the app | First launch works offline (ADR-0006) |
| Test the per-IP rate limit, and forward the client IP from the dashboard (`trust proxy`) | Gaps noted in #40 and #45 |
| Handle the Dependabot majors (NestJS 12, Next 16, ESLint 10, `cupertino_icons` 2) one group at a time | Keep dependencies current without breaking CI |
