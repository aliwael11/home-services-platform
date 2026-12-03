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
- [ ] Config from environment variables, validated at startup
- [ ] Prisma + PostgreSQL connection, migrations folder
- [ ] Global prefix `/api/v1`, `ValidationPipe` (`whitelist`, `forbidNonWhitelisted`)
- [ ] Errors as RFC 9457 Problem Details with stable `code`s
- [ ] Structured JSON logs (pino) with request ID; phone numbers masked
- [ ] `GET /health` (checks the database)
- [ ] CI: PostgreSQL service + e2e tests

### US-01 · OTP login
- [ ] API: `users`, `otp_codes`, `refresh_tokens` tables (migration)
- [ ] API: `SmsSender` port + `ConsoleSmsSender` adapter
- [ ] API: `POST /auth/otp/request` (validation, 60 s cooldown, per-IP limit)
- [ ] API: `POST /auth/otp/verify` (5 min expiry, 5 attempts → 15 min block, auto-create account)
- [ ] API: JWT access token + rotating refresh token, `POST /auth/refresh` with reuse detection
- [ ] MOB: phone screen (M2) and OTP screen (M3)

### US-02 · Profile
- [ ] API: `GET /me`, `PATCH /me`
- [ ] MOB: name entry after first login, "My Account" screen

### US-03 · Logout
- [ ] API: `POST /auth/logout` revokes the refresh token family
- [ ] MOB: logout button, clear secure storage

### US-12 · Admin login
- [ ] API: argon2id hashing, `POST /admin/auth/login`, lock after 5 failures
- [ ] API: `RolesGuard`: customer tokens get `403` on `/admin/*`
- [ ] API: seed script creates the first admin from env variables
- [ ] WEB: login page (D1), refresh token in an `HttpOnly` cookie

## Risks
| Risk | Mitigation |
|---|---|
| No SMS provider chosen yet (PRD Q3) | `SmsSender` port; dev adapter logs the code. Provider adapter added when chosen. |
| First time using Prisma 7 driver adapters | Spike it in the foundation task before building features on it. |

## Review & retrospective
*Filled in at the end of the sprint.*
