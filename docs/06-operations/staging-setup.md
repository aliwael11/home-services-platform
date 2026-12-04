# Staging setup

How to create the `staging` environment chosen in [ADR-0008](../adr/0008-staging-hosting.md) and [ADR-0009](../adr/0009-api-on-vercel.md) (the API moved from Render to Vercel). The accounts are created by the Product Owner, on free plans with no payment card. Secrets are typed into the hosts' settings only, never into the repository or a chat.

Order: database, then API, then dashboard (the dashboard needs the API's URL).

## 1. Database: Neon

1. Sign up at [neon.com](https://neon.com) (Free plan).
2. Create a project: name `altamayoz-staging`, Postgres 16 or newer, region **AWS Europe Central 1 (Frankfurt)**.
3. Copy the **direct** connection string (not the pooled one, because `prisma migrate deploy` needs a direct connection). It looks like `postgresql://…@ep-….eu-central-1.aws.neon.tech/neondb?sslmode=require`.

## 2. API: Vercel

The API and the dashboard are two Vercel projects from the same repository ([ADR-0009](../adr/0009-api-on-vercel.md)).

1. Sign up at [vercel.com](https://vercel.com) with GitHub (Hobby plan), and allow access to the `home-services-platform` repository only.
2. **Add New → Project**, import the repository, then:

| Setting | Value |
|---|---|
| Project name | `altamayoz-api-staging` |
| Framework | NestJS (detected) |
| Root directory | `apps/api` |
| Install and build commands | from [`apps/api/vercel.json`](../../apps/api/vercel.json): installs only the API's workspace, then runs [`vercel-build.sh`](../../apps/api/vercel-build.sh) |
| Region | Frankfurt (`fra1`, set in `vercel.json`), next to the Neon database |
| Production branch | `main` |

3. Environment variables (Production):

| Variable | Value |
|---|---|
| `APP_ENV` | `staging` |
| `DATABASE_URL` | the Neon connection string from step 1 |
| `JWT_SECRET` | 32+ random characters (`openssl rand -base64 48`) |
| `OTP_PEPPER` | 32+ random characters, different from `JWT_SECRET` |
| `ADMIN_EMAIL` | the demo admin's email |
| `ADMIN_PASSWORD` | 12+ characters, kept in a password manager |
| `DEMO_OTP_PHONES` | `0500000001,0500000002` (the demo customers) |
| `DEMO_OTP_CODE` | 6 digits of your choice |
| `TRUST_PROXY` | `1` (Vercel's proxy in front of the API) |
| `LOG_LEVEL` | `info` |

4. **Deploy.** The build applies the migrations and runs both seeds, then Vercel serves `src/main.ts` as one function.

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
| `API_URL` | `https://altamayoz-api-staging.vercel.app/api/v1` (the API project's URL + `/api/v1`) |
| `TRUSTED_PROXY_HOPS` | `1`: Vercel overwrites `X-Forwarded-For` with the client's IP ([docs](https://vercel.com/docs/headers/request-headers)) |

4. **Deploy.** Vercel builds every push to `main`, and skips the build when a commit doesn't touch the dashboard ([monorepos](https://vercel.com/docs/monorepos)).

The build refuses a plain `http://` `API_URL` (localhost excepted), because admin passwords and tokens go to that URL. The session cookies are `HttpOnly`, `SameSite=Strict` and `Secure` in production builds.

## What each API deploy does

[`apps/api/vercel-build.sh`](../../apps/api/vercel-build.sh), the same steps as the Docker image's [`docker-start.sh`](../../apps/api/docker-start.sh) but at build time:
1. `prisma migrate deploy`: applies new migrations, and does nothing when there are none.
2. With `APP_ENV=staging` only: the normal seed (admin, cities, catalog, teams), then the demo seed (two fictional customers and six orders, one in each status). Both only add what is missing, so every deploy is safe.

The Docker image (`apps/api/Dockerfile`) stays: it runs the same API anywhere that runs containers.

## Check it

```bash
curl https://altamayoz-api-staging.vercel.app/api/v1/health
```

The first call after a quiet spell takes a few seconds: the function starts and Neon wakes up. Then `{"status":"ok","database":"up"}`.

Then open the Vercel URL and log in with `ADMIN_EMAIL` / `ADMIN_PASSWORD`: the orders page shows the six demo orders.

## Notes

- **CORS stays off.** No browser calls the API: the dashboard calls it from its server, and the mobile app is native.
- **Rate limits on staging.** Admin logins reach the API from the dashboard's server, so the per-IP limit on `/admin/auth/login` counts the dashboard host, not each admin. That is fine for a demo; production needs the dashboard's proxy to be trusted.
- **Data loss.** Free plans have no backups. To start again, delete and recreate the Neon project (or its database) and redeploy: the seeds recreate the demo data.
