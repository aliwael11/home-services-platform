# AL TAMAYOZ — API (NestJS)

REST API for the customer app and the admin dashboard. Contract: [`docs/02-design/api/openapi.yaml`](../../docs/02-design/api/openapi.yaml). Architecture: [`docs/02-design/architecture.md`](../../docs/02-design/architecture.md).

## Run locally

```bash
cp .env.example .env          # from apps/api
npm run db:up                 # from the repo root: PostgreSQL in Docker
npm run db:generate           # Prisma client -> src/generated/prisma (git-ignored)
npm run db:deploy             # apply migrations
npm run db:seed               # first admin account
npm run start:dev             # http://localhost:3000/api/v1/health
```

## Scripts

| Script | What it does |
|---|---|
| `start:prod` | Run the built app (`node dist/src/main`) |
| `db:seed:demo` | Demo customers and orders for staging; refused with `APP_ENV=production` |
| `start:dev` | Run with watch mode (see [below](#watch-mode-when-the-dev-server-runs-old-code)) |
| `lint` / `typecheck` | ESLint / TypeScript checks |
| `test` | Unit tests (no database) |
| `test:e2e` | HTTP tests against a real PostgreSQL (`DATABASE_URL`) |
| `db:generate` | Generate the Prisma client |
| `db:migrate` | Create and apply a new migration (development) |
| `db:deploy` | Apply existing migrations (CI, production) |
| `db:seed` | Create seed data (first admin from `ADMIN_EMAIL` / `ADMIN_PASSWORD`); safe to re-run |
| `db:studio` | Browse the database in Prisma Studio |

## Environments (`APP_ENV`)

`APP_ENV` says where the API runs ([ADR-0008](../../docs/adr/0008-staging-hosting.md)); `NODE_ENV` only says how it was built.

| `APP_ENV` | Console SMS / no-op push | Demo OTP (`DEMO_OTP_PHONES`, `DEMO_OTP_CODE`) |
|---|---|---|
| `local` (default) | Allowed, unless `NODE_ENV=production` | Refused |
| `staging` | Allowed, also in a production build | Allowed: the listed numbers get the fixed code |
| `production` | Refused | Refused |

The API refuses to start with a setting that is not allowed. The demo code only replaces the random code; expiry, the 60-second cooldown, the hourly limit and the lock after 5 wrong codes still apply.

## Docker image (staging)

```bash
# from the repository root
docker build -f apps/api/Dockerfile -t altamayoz-api .
```

On start the container applies migrations, seeds staging (`APP_ENV=staging` only) and runs the API. Hosting and the settings are in [staging-setup.md](../../docs/06-operations/staging-setup.md).

## Watch mode: when the dev server runs old code

`start:dev` compiles with the TypeScript watcher and restarts the app **only after a build with
0 errors**. Checked in Sprint 6 (1-hour time box):

- A new file, also in a new folder, is picked up: it is compiled as soon as it is saved, and the
  app restarts with it (checked by importing it from `main.ts`).
- A build that ends with errors (for example while a change is half written across several
  files) **does not restart the app**. The old process keeps answering requests with the old
  code until the next build with 0 errors. This matches what was seen in Sprint 4.
- Not reproduced: many files arriving at once (a branch switch or `git pull`) or a new Prisma
  client from `db:generate`. Restart in those cases to be safe.

Before a manual check, look at the end of the dev server output: `Found 0 errors` followed by
`Nest application successfully started` means the running app is the code on disk. If you are
not sure, stop the server (`Ctrl+C`) and run `npm run start:dev` again.

## Structure

```
src/
├── app.module.ts         # root module
├── app.setup.ts          # global prefix, validation, error filter, logger (shared with tests)
├── config/env.ts         # env variables, validated at startup (zod)
├── common/
│   ├── errors/           # AppError, RFC 9457 Problem Details filter, validation pipe
│   └── logging/          # pino logger with request IDs
├── prisma/               # PrismaService (the only DB client)
└── health/               # GET /api/v1/health
```

Feature modules (`auth`, `users`, `catalog`, `orders`, …) follow the layering in the architecture doc: controller → service → domain → repository.
