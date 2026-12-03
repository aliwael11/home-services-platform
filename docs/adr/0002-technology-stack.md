# ADR-0002: Technology stack

- **Status:** Accepted
- **Date:** 2026-12-03

## Context
The platform has three clients of one backend:

1. A **customer mobile app** for iOS and Android, Arabic-first (RTL).
2. An **admin web dashboard** used on desktop.
3. A **backend API** holding business rules (order state machine, pricing, assignment rules) and data.

Constraints and drivers:
- Small team (one developer), so one codebase per app is required: no separate native iOS/Android apps.
- Business rules must live on the server, not in clients ([NFR-REL-04](../01-requirements/non-functional-requirements.md)).
- Data is highly relational (customers → orders → service options → services → categories; teams; history).
- The project is also a portfolio piece, so it should show real backend engineering rather than hide it behind a Backend-as-a-Service.

## Decision

| Layer | Choice |
|---|---|
| Mobile app | **Flutter** (Dart) |
| Admin dashboard | **Next.js** (React, TypeScript, App Router) |
| Backend API | **NestJS** (Node.js, TypeScript), REST + OpenAPI |
| Database | **PostgreSQL** |
| ORM / migrations | **Prisma** |
| Local environment | **Docker Compose** |
| CI | **GitHub Actions** |
| Repository | **Monorepo** (`apps/api`, `apps/mobile`, `apps/dashboard`) |

## Alternatives considered

| Option | Why not chosen |
|---|---|
| React Native (Expo) for mobile | Would allow TypeScript everywhere. Flutter chosen for its strong RTL support, consistent UI rendering across platforms, and performance. |
| Supabase / Firebase as backend | Much faster to start, but business logic would be spread across database policies and edge functions, and it shows less backend engineering. Can be revisited for specific features (e.g. push notifications via FCM). |
| Express.js | Minimal and flexible, but lacks built-in structure (modules, dependency injection, validation pipes, guards). NestJS enforces a layered architecture that scales better. |
| MongoDB | Data is relational with strong consistency needs (orders, prices, assignments). PostgreSQL fits better. |
| TypeORM | Prisma offers a clearer schema file, type-safe client and simpler migrations. |
| Separate repositories per app | More overhead (versioning, CI, cross-repo changes) for a single developer. A monorepo keeps docs, API contract and apps in sync. |

## Consequences
- **Two languages:** TypeScript (API, dashboard) and Dart (mobile). API types won't be shared automatically with Flutter; we will generate a Dart client from the **OpenAPI spec** to keep them in sync.
- The OpenAPI spec becomes the contract between backend and clients (contract-first design).
- Docker is required to run the stack locally.
- Hosting decisions (API, DB, dashboard) are deferred to a later ADR.
