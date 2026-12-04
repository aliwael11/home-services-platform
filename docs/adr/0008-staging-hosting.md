# ADR-0008: Free hosting for the staging environment

- **Status:** Accepted; the API part is superseded by [ADR-0009](0009-api-on-vercel.md)
- **Date:** 2026-12-04

## Context
Release 1.0 needs one hosted `staging` environment for the test plan, the screenshots and the screen recording. The Product Owner decided at Sprint 6 planning: **free cloud hosting, demo mode, no paid accounts** ([sprint-06.md](../04-sprints/sprint-06.md)). `production` is not deployed in 1.0.

What has to run:
- **API**: NestJS 11 on Node.js 24, one stateless process (ADR-0003). It runs `prisma migrate deploy` before it starts.
- **PostgreSQL**: small data (a demo seed and test orders), well under 100 MB.
- **Dashboard**: Next.js 15 with server components, server actions and HttpOnly cookies. It calls the API from the server only (`API_URL`).
- **CD**: deploy when `main` changes **and CI is green** ([architecture.md](../02-design/architecture.md)).

Free tiers change often (several changed in 2026), so the limits below were checked on 2026-12-04 on the providers' own pages, where they could be found:

| Option | Free limits that matter here | Problem for us |
|---|---|---|
| **Render** web service | Sleeps after 15 min without traffic, about 1 min to wake. 750 instance hours per month per workspace. Filesystem is not persistent. "Do not use them for production" ([docs](https://render.com/docs/free)) | Cold start before a demo; fine for staging |
| Render Postgres | **Expires 30 days after creation**, then deleted after 14 more days. 1 GB, no backups ([docs](https://render.com/docs/free)) | Would have to be recreated every month |
| **Neon** Postgres | 1 GB per project, 100 compute-hours per project per month, scales to zero after 5 min. Limits suspend compute or block writes, and "none of these limits delete your data". No expiry is mentioned ([docs](https://neon.com/docs/introduction/plans)) | First query after idle waits for the database to wake |
| **Vercel** Hobby | Functions up to 300 s, 100 deployments per day, logs kept 1 hour ([limits](https://vercel.com/docs/limits), [Hobby](https://vercel.com/docs/plans/hobby)). Hobby is described as for **non-commercial personal** use (reported by several sources; the wording was not on the two pages read) | A portfolio project is personal and non-commercial |
| Railway | $5 trial, then $1 of usage per month (secondary sources) | Too small to keep the API and a database running |
| Fly.io, Koyeb | Need a payment card; reports about their free plans conflict (secondary sources) | Against "no paid accounts", and unclear |
| A free VM (for example Oracle Cloud) | A whole server | We would run the OS, TLS and updates ourselves; too much work for a staging demo |

## Decision
- **API → Render**, one free **web service** built from a `Dockerfile` in `apps/api` (the same image runs locally). It starts with `prisma migrate deploy`, then `node dist/main`. Health check: `/api/v1/health`.
- **Database → Neon**, one free project. It is kept apart from Render's free Postgres, which expires after 30 days.
- **Dashboard → Vercel**, Hobby plan, root directory `apps/dashboard`, with `API_URL` set to the Render URL.
- **Region:** Frankfurt for Render and Neon (AWS `eu-central-1`), the closest region to Saudi Arabia that both offer, so the API and the database sit together.
- **CD:** Render's **Auto-Deploy "After CI Checks Pass"**: Render deploys a `main` commit only after all its GitHub checks pass ([docs](https://render.com/docs/deploys)). Vercel builds on every push to `main` from its Git integration, but the dashboard's own CI job already gates what reaches `main` (branch protection, ADR-0005). No deploy secrets are stored in GitHub Actions.
- **Secrets** (`DATABASE_URL`, JWT secrets, `ADMIN_*`, the demo OTP settings) live only in the Render and Vercel project settings. The repository keeps `.env.example` only.
- Accounts are created by the Product Owner, in their own name, with free plans and no payment card. Claude prepares the configuration files and a step-by-step setup guide; it does not sign up or enter credentials.

## Consequences
- Staging costs nothing, and no account has a card that could be charged.
- **Cold start:** after 15 minutes without traffic the first request waits about a minute (Render), plus a short wake of the database (Neon). The smoke check and the recording start by calling `/health` and waiting for `200`. The mobile app's request timeout must survive the first call, or the test plan notes it.
- No backups on the free plans. The demo seed recreates all demo data in one command, so data loss only costs a re-seed.
- Render can restart a free service at any time, and the filesystem is not kept. The API already keeps nothing on disk.
- The staging URLs are not advertised (Sprint 6 decision), so the free limits (750 hours, 100 compute-hours, 5 GB transfer) are far away.
- If a free tier changes or disappears, only the hosting changes: the API is a plain Docker image with a Postgres URL, and the dashboard is a standard Next.js app. This ADR is then superseded by a new one.
- Real production needs paid plans (no sleep, backups, a non-commercial clause that no longer fits). That goes in the go-live checklist (`docs/06-operations/going-live.md`).
