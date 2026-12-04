# Staging setup

How to create the `staging` environment chosen in [ADR-0008](../adr/0008-staging-hosting.md). The accounts are created by the Product Owner, on free plans with no payment card. Secrets are typed into the hosts' settings only, never into the repository or a chat.

Order: database, then API, then dashboard (the dashboard needs the API's URL).

## 1. Database: Neon

1. Sign up at [neon.com](https://neon.com) (Free plan).
2. Create a project: name `altamayoz-staging`, Postgres 16 or newer, region **AWS Europe Central 1 (Frankfurt)**.
3. Copy the **direct** connection string (not the pooled one, because `prisma migrate deploy` needs a direct connection). It looks like `postgresql://…@ep-….eu-central-1.aws.neon.tech/neondb?sslmode=require`.

## 2. API: Render

1. Sign up at [render.com](https://render.com) with GitHub, and allow access to the `home-services-platform` repository only.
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
| `JWT_SECRET` | 48+ random characters (`openssl rand -base64 48`) |
| `OTP_PEPPER` | 48+ random characters, different from `JWT_SECRET` |
| `ADMIN_EMAIL` | the demo admin's email |
| `ADMIN_PASSWORD` | 12+ characters, kept in a password manager |
| `DEMO_OTP_PHONES` | `0500000001,0500000002` (the demo customers) |
| `DEMO_OTP_CODE` | 6 digits of your choice |
| `TRUST_PROXY` | `1` (Render's proxy in front of the API; confirmed in the smoke check) |
| `LOG_LEVEL` | `info` |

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

4. **Deploy.** Vercel builds every push to `main`, and skips the build when a commit doesn't touch the dashboard ([monorepos](https://vercel.com/docs/monorepos)).

The build refuses a plain `http://` `API_URL` (localhost excepted), because admin passwords and tokens go to that URL. The session cookies are `HttpOnly`, `SameSite=Strict` and `Secure` in production builds.

## What the container does on each start

[`apps/api/docker-start.sh`](../../apps/api/docker-start.sh):
1. `prisma migrate deploy`: applies new migrations, and does nothing when there are none.
2. With `APP_ENV=staging` only: the normal seed (admin, cities, catalog, teams), then the demo seed (two fictional customers and six orders, one in each status). Both only add what is missing, so restarts are safe.
3. Starts the API.

## Check it

```bash
curl https://altamayoz-api-staging.onrender.com/api/v1/health
```

The first call after 15 idle minutes can take about a minute (the free instance wakes up). Then `{"status":"ok","database":"up"}`.

Then open the Vercel URL and log in with `ADMIN_EMAIL` / `ADMIN_PASSWORD`: the orders page shows the six demo orders.

## Notes

- **CORS stays off.** No browser calls the API: the dashboard calls it from its server, and the mobile app is native.
- **Rate limits on staging.** Admin logins reach the API from the dashboard's server, so the per-IP limit on `/admin/auth/login` counts the dashboard host, not each admin. That is fine for a demo; production needs the dashboard's proxy to be trusted.
- **Data loss.** Free plans have no backups. To start again, delete and recreate the Neon project (or its database) and redeploy: the seeds recreate the demo data.
