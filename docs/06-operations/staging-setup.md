# Staging setup

How to create the `staging` environment chosen in [ADR-0008](../adr/0008-staging-hosting.md). The accounts are created by the Product Owner, on free plans. Render asks for a payment card even on its Free plan (a temporary $1 check); Neon and Vercel do not. Secrets are typed into the hosts' settings only, never into the repository or a chat.

Order: database, then API, then dashboard (the dashboard needs the API's URL).

## 1. Database: Neon

1. Sign up at [neon.com](https://neon.com) (Free plan).
2. Create a project: name `altamayoz-staging`, Postgres 16 or newer, region **AWS Europe Central 1 (Frankfurt)**.
3. Copy the **direct** connection string (not the pooled one, because `prisma migrate deploy` needs a direct connection). It looks like `postgresql://…@ep-….eu-central-1.aws.neon.tech/neondb?sslmode=require`.

## 2. API: Render

1. Sign up at [render.com](https://render.com) with GitHub, and install the **Render GitHub app** for the `home-services-platform` repository only. Without the app (a service created from the public repository URL), Auto-Deploy is locked to "On Commit" and cannot wait for CI.
2. **New → Web Service**, pick the repository, then:

| Setting | Value |
|---|---|
| Name | `altamayoz-api-staging` |
| Region | Frankfurt (EU Central) |
| Branch | `main` |
| Language | Docker |
| Docker build context directory | `.` (the repository root, because the workspaces share one lockfile) |
| Dockerfile path | `apps/api/Dockerfile` |
| Instance type | Free |
| Health check path | `/api/v1/health` |
| Auto-Deploy | **After CI Checks Pass** |

3. Environment variables:

| Variable | Value |
|---|---|
| `APP_ENV` | `staging` |
| `DATABASE_URL` | the Neon connection string from step 1 |
| `JWT_SECRET` | random, at least 32 characters (Render's **Generate** button, or `openssl rand -base64 48`) |
| `OTP_PEPPER` | random, at least 32 characters, different from `JWT_SECRET` (**Generate** again) |
| `ADMIN_EMAIL` | the demo admin's email |
| `ADMIN_PASSWORD` | 12+ characters, kept in a password manager |
| `DEMO_OTP_PHONES` | `0500000001,0500000002` (the demo customers) |
| `DEMO_OTP_CODE` | 6 digits of your choice |
| `TRUST_PROXY` | `3`: Cloudflare, Render's load balancer and a local proxy sit in front of the API. With `1` the per-IP limit counted proxy addresses ([#115](https://github.com/aliwael11/home-services-platform/issues/115)); checked with TP-82/83 |
| `LOG_LEVEL` | `info` |
| `SENTRY_DSN` | The API project's DSN ([error tracking](error-tracking.md)) |

Render sets `PORT` itself; the image already sets `NODE_ENV=production`.

4. **Create Web Service.** The first deploy builds the image (a few minutes), applies the migrations, runs both seeds and starts the API.

## 3. Dashboard: Vercel

1. Sign up at [vercel.com](https://vercel.com) with GitHub (Hobby plan), and allow access to the `home-services-platform` repository only.
2. **Add New → Project**, import the repository, then:

| Setting | Value |
|---|---|
| Project name | `altamayoz-dashboard-staging` |
| Framework | Next.js (detected) |
| Root directory | `apps/dashboard` |
| Include files outside the root directory | **On** (default): the lockfile is at the repository root |
| Install command | from [`apps/dashboard/vercel.json`](../../apps/dashboard/vercel.json): installs only the dashboard's workspace from the root lockfile |
| Production branch | `main` |

3. Environment variables (Production):

| Variable | Value |
|---|---|
| `API_URL` | `https://altamayoz-api-staging.onrender.com/api/v1` (the Render URL + `/api/v1`) |
| `TRUSTED_PROXY_HOPS` | `1`: Vercel overwrites `X-Forwarded-For` with the client's IP ([docs](https://vercel.com/docs/headers/request-headers)) |
| `NEXT_PUBLIC_SENTRY_DSN` | The dashboard project's DSN ([error tracking](error-tracking.md)) |

4. **Deploy.** Vercel builds every push to `main`, and skips the build when a commit doesn't touch the dashboard ([monorepos](https://vercel.com/docs/monorepos)).

The build refuses a plain `http://` `API_URL` (localhost excepted), because admin passwords and tokens go to that URL. The session cookies are `HttpOnly`, `SameSite=Strict` and `Secure` in production builds.

## What the container does on each start

[`apps/api/docker-start.sh`](../../apps/api/docker-start.sh):
1. `prisma migrate deploy`: applies new migrations, and does nothing when there are none.
2. With `APP_ENV=staging` only: the normal seed (admin, cities, catalog, teams), then the demo seed (two fictional customers and six orders, one in each status). Both only add what is missing, so restarts are safe.
3. Starts the API.

## Check it

Live since 2026-12-05: API `https://altamayoz-api-staging.onrender.com/api/v1`, dashboard `https://altamayoz-dashboard-staging.vercel.app`.

```bash
curl https://altamayoz-api-staging.onrender.com/api/v1/health
```

The first call after 15 idle minutes can take about a minute (the free instance wakes up). Then `{"status":"ok","database":"up"}`.

Then open the Vercel URL and log in with `ADMIN_EMAIL` / `ADMIN_PASSWORD`: the orders page shows the six demo orders (three for each demo customer).

## Notes

- **CORS stays off.** No browser calls the API: the dashboard calls it from its server, and the mobile app is native.
- **Rate limits on staging.** Admin logins reach the API from the dashboard's server, so the per-IP limit on `/admin/auth/login` counts the dashboard host, not each admin. That is fine for a demo; production needs the dashboard's proxy to be trusted.
- **Data loss.** An encrypted backup is made every day ([backups](backups.md)). To start again with demo data instead, delete and recreate the Neon project (or its database) and redeploy: the seeds recreate the demo data.
