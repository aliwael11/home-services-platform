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
| `start:dev` | Run with watch mode |
| `lint` / `typecheck` | ESLint / TypeScript checks |
| `test` | Unit tests (no database) |
| `test:e2e` | HTTP tests against a real PostgreSQL (`DATABASE_URL`) |
| `db:generate` | Generate the Prisma client |
| `db:migrate` | Create and apply a new migration (development) |
| `db:deploy` | Apply existing migrations (CI, production) |
| `db:seed` | Create seed data (first admin from `ADMIN_EMAIL` / `ADMIN_PASSWORD`); safe to re-run |
| `db:studio` | Browse the database in Prisma Studio |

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
