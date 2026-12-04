# ADR-0009: Staging API on Vercel instead of Render

- **Status:** Accepted
- **Date:** 2026-12-04
- **Supersedes:** the API part of [ADR-0008](0008-staging-hosting.md)

## Context
ADR-0008 put the staging API on a free Render web service. When the Product Owner created it, Render asked for a payment card (a temporary authorization) before deploying, even on the free instance type. Sprint 6 planning said **no paid accounts**, and the PO chose not to add a card.

The other no-card options checked on 2026-12-04 were weaker: Railway is a trial with a small monthly credit, and the smaller container hosts have tight limits and no track record. Vercel was already in the plan for the dashboard, and the PO already had a Hobby account with no card. Vercel runs NestJS apps as one Vercel Function with no code changes: it finds `src/main.ts`, which calls `app.listen()` ([docs](https://vercel.com/docs/frameworks/backend/nestjs)). Hobby functions run up to 300 s, with 2 GB of memory and a 250 MB bundle ([limits](https://vercel.com/docs/functions/limitations)).

## Decision
- **API → Vercel**, a second Hobby project from the same repository, root directory `apps/api`, region `fra1` (Frankfurt, next to the Neon database).
- [`apps/api/vercel.json`](../../apps/api/vercel.json) installs only the API's workspace and rebuilds Prisma's engines (the root lockfile is shared), then runs [`apps/api/vercel-build.sh`](../../apps/api/vercel-build.sh).
- A function has no start script, so the steps that `docker-start.sh` runs at start move to **build time**: `prisma generate`, `prisma migrate deploy`, and with `APP_ENV=staging` both seeds. The seeds only add what is missing, so every deploy is safe.
- Database (Neon) and dashboard (Vercel) stay as in ADR-0008. The dashboard's `API_URL` points to the API project's URL.
- The `Dockerfile` stays, so the API still runs on any container host (for example a paid host in production).

## Consequences
- ✅ No payment card, and one host for both apps: one place for logs and deploys.
- ✅ No code change in the API itself. Deploys follow `main` through Vercel's GitHub app.
- ⚠️ Migrations run in the build. A failed migration fails the deploy and the old version keeps serving, which is the safe side.
- ⚠️ Each instance has its own memory, so the in-memory rate limits (OTP, admin login) count per instance. Fine for a demo; production needs a shared store (see the go-live checklist).
- ⚠️ A cold start after a quiet spell (the function starts and Neon wakes up) takes a few seconds, instead of Render's minute.
- ⚠️ Deploying to `main` no longer waits for CI, unlike ADR-0008's "after CI checks pass". Branch protection still keeps red PRs out of `main`.
