# AL TAMAYOZ — Home Services Platform

> A full-stack platform for booking and managing home services (cleaning, pest control, pigeon control) across the Asir region, Saudi Arabia.

**Status:** 🟢 Sprint 5 (notifications, ratings, overview) done: every *Must* story of Release 1.0 works end to end, plus notifications, ratings and the dashboard overview (map pin and online payment stay in the backlog). Phase 4 (testing, staging deployment in demo mode, demo) planned as Sprint 6.

| App | Tech | Purpose |
|---|---|---|
| `apps/mobile` | Flutter | Customer app (iOS & Android), Arabic-first |
| `apps/dashboard` | Next.js | Admin dashboard for operations staff |
| `apps/api` | NestJS · PostgreSQL · Prisma | REST API and business rules |

## Screens

<p align="center">
  <img src="docs/03-ui-design/screens/m04-home.png" width="200">
  <img src="docs/03-ui-design/screens/m05-service-details.png" width="200">
  <img src="docs/03-ui-design/screens/m06-booking-details.png" width="200">
  <img src="docs/03-ui-design/screens/m10-order-tracking.png" width="200">
</p>
<p align="center">
  <img src="docs/03-ui-design/screens/d2-orders-overview.png" width="820">
</p>

All 18 screens: [UI Design gallery](docs/03-ui-design/README.md#gallery)

## Features (Release 1.0)
- 📱 Phone + OTP login for customers
- 🧹 Service catalog with options and prices
- 📅 Booking with city, address, date and time slot
- 📍 Live order tracking through a validated order lifecycle
- 🖥️ Admin dashboard: orders, team assignment, status updates
- 🧾 Catalog and team management
- 🌐 Arabic (RTL) and English

See the full scope in the [PRD](docs/01-requirements/PRD.md).

## Documentation

| Phase | Document |
|---|---|
| Requirements | [Product Requirements (PRD)](docs/01-requirements/PRD.md) |
| | [User Stories & Acceptance Criteria](docs/01-requirements/user-stories.md) |
| | [Non-Functional Requirements](docs/01-requirements/non-functional-requirements.md) |
| | [Glossary](docs/01-requirements/glossary.md) |
| Design | [System Architecture (C4)](docs/02-design/architecture.md) |
| | [Database Design (ERD)](docs/02-design/database.md) |
| | [API Design Guidelines](docs/02-design/api-design.md) · [OpenAPI spec](docs/02-design/api/openapi.yaml) |
| UI/UX | [UI Design & tokens](docs/03-ui-design/README.md) · [Stitch prompts](docs/03-ui-design/stitch-prompts.md) |
| | [Low-fidelity wireframe prototype](docs/wireframes/low-fi-prototype.html) |
| Sprints | [Sprint 1 — Authentication](docs/04-sprints/sprint-01.md) · [Sprint 2 — Catalog & Booking](docs/04-sprints/sprint-02.md) · [Sprint 3 — Order Lifecycle](docs/04-sprints/sprint-03.md) · [Sprint 4 — Admin & Extras](docs/04-sprints/sprint-04.md) · [Sprint 5 — Notifications & Insights](docs/04-sprints/sprint-05.md) · [Sprint 6 — Release 1.0](docs/04-sprints/sprint-06.md) |
| Decisions | [ADR-0001 Record decisions](docs/adr/0001-record-architecture-decisions.md) · [ADR-0002 Tech stack](docs/adr/0002-technology-stack.md) · [ADR-0003 Modular monolith](docs/adr/0003-modular-monolith.md) · [ADR-0004 Authentication](docs/adr/0004-authentication.md) · [ADR-0005 Monorepo & workflow](docs/adr/0005-monorepo-and-workflow.md) · [ADR-0006 Mobile architecture](docs/adr/0006-mobile-app-architecture.md) · [ADR-0007 Majors for 1.0](docs/adr/0007-dependency-majors-for-release-1.md) · [ADR-0008 Staging hosting](docs/adr/0008-staging-hosting.md) |

## Architecture at a glance

```mermaid
flowchart LR
    mobile["📱 Flutter app"] -->|HTTPS · JWT| api["⚙️ NestJS API"]
    dash["🖥️ Next.js dashboard"] -->|HTTPS · JWT| api
    api -->|Prisma| db[("PostgreSQL")]
    api --> ext["SMS · FCM · Payments"]
```

## Getting Started

Prerequisites: Node.js 24, Docker Desktop, Flutter SDK.

```bash
cp .env.example .env                      # local DB password and port
cp apps/api/.env.example apps/api/.env    # API settings (DATABASE_URL)
npm install
npm run db:up                             # PostgreSQL in Docker (port 5433)
npm run db:generate -w apps/api           # Prisma client
npm run db:deploy -w apps/api             # apply migrations
npm run db:seed -w apps/api               # first admin (ADMIN_EMAIL / ADMIN_PASSWORD)
npm run dev:api                           # http://localhost:3000/api/v1/health
npm run dev:dashboard                     # http://localhost:3001
```

Tests: `npm test -w apps/api` (unit), `npm run test:e2e -w apps/api` (uses its own `altamayoz_test` database, created and migrated automatically, so your dev data is never wiped), `npm test -w apps/dashboard`, `flutter test` in `apps/mobile`.

Workflow, branching and commit conventions: [CONTRIBUTING.md](CONTRIBUTING.md).

## Roadmap

- [x] **Phase 1a** — Requirements: PRD, user stories, NFRs, glossary
- [x] **Phase 1b** — Technical design: architecture, ERD, API contract (OpenAPI), ADRs
- [x] **Phase 1c** — UI/UX design: 18 high-fidelity screens (Google Stitch) + design tokens
- [x] **Phase 2** — Setup: monorepo, Docker, CI/CD, branch protection, [project board](https://github.com/users/aliwael11/projects/2)
- [ ] **Phase 3** — Sprints: API → mobile app → dashboard
  - [x] [Sprint 1](docs/04-sprints/sprint-01.md) — Authentication: OTP login, profile, logout, admin login
  - [x] [Sprint 2](docs/04-sprints/sprint-02.md) — Catalog & booking: browse services, details, book with cash
  - [x] [Sprint 3](docs/04-sprints/sprint-03.md) — Order lifecycle: my orders, tracking, cancel, admin orders table and details
- [ ] **Phase 4** — Release 1.0: testing, deployment, demo

## License
TBD

---

*Portfolio project. All business data (prices, customers, teams) is sample data.*
