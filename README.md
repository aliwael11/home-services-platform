# AL TAMAYOZ — Home Services Platform

> A full-stack platform for booking and managing home services (cleaning, pest control, pigeon control) across the Asir region, Saudi Arabia.

**Status:** 🟢 Release 1.0 done: 20 of 22 user stories, tested locally and on staging ([test results](docs/05-testing/test-plan.md#11-results)). Release 1.1 is in progress: [Sprint 7](docs/04-sprints/sprint-07.md) added account deletion, the privacy pages and order-flow fixes, [Sprint 8](docs/04-sprints/sprint-08.md) made the orders page faster to work with, [Sprint 9](docs/04-sprints/sprint-09.md) added a security review and a load test, [Sprint 10](docs/04-sprints/sprint-10.md) added a map for the address and welcome screens, and [Sprint 11](docs/04-sprints/sprint-11.md) added a button to call the team, daily backups and error tracking. See [Known limitations](#known-limitations).

| App | Tech | Purpose |
|---|---|---|
| `apps/mobile` | Flutter | Customer app (iOS & Android), Arabic-first |
| `apps/dashboard` | Next.js | Admin dashboard for operations staff |
| `apps/api` | NestJS · PostgreSQL · Prisma | REST API and business rules |

## Demo

One order from start to finish (71 s, local run with the demo data): the customer books in the app → the admin assigns a team → "On the way" → the push notification opens the order → completed → the customer rates it → reports.

<p align="center">
  <a href="docs/assets/release-1.0/demo.mp4"><img src="docs/assets/release-1.0/demo-poster.png" width="820" alt="Demo video: the customer app and the admin dashboard side by side"></a><br>
  <sub>Click to play the video</sub>
</p>

## Screens

The built app next to its design, with the demo data. All 18 designs: [UI gallery](docs/03-ui-design/README.md#gallery).

| | Built | Design |
|---|---|---|
| Welcome | <img src="docs/assets/sprint-10/m-welcome.jpg" width="220"> | <img src="docs/03-ui-design/screens/m01-onboarding.png" width="220"> |
| Home | <img src="docs/assets/sprint-8/m-home.png" width="220"> | <img src="docs/03-ui-design/screens/m04-home.png" width="220"> |
| Service details | <img src="docs/assets/release-1.0/m-service.png" width="220"> | <img src="docs/03-ui-design/screens/m05-service-details.png" width="220"> |
| Booking | <img src="docs/assets/sprint-10/m-booking.jpg" width="220"> | <img src="docs/03-ui-design/screens/m06-booking-details.png" width="220"> |
| Pick on map | <img src="docs/assets/sprint-10/m-map.jpg" width="220"> | Not designed |
| My orders | <img src="docs/assets/release-1.0/m-orders.png" width="220"> | <img src="docs/03-ui-design/screens/m09-my-orders.png" width="220"> |
| Order tracking | <img src="docs/assets/sprint-11/m-tracking.jpg" width="220"> | <img src="docs/03-ui-design/screens/m10-order-tracking.png" width="220"> |

**Admin dashboard** (Arabic, right-to-left):

<p align="center">
  <img src="docs/assets/sprint-8/d-orders.jpg" width="820"><br>
  <sub>Orders: key numbers, filters and search, and a team list on new orders</sub>
</p>
<p align="center">
  <img src="docs/assets/release-1.0/d-order-details.png" width="820"><br>
  <sub>Order details: customer, address, price with VAT, team, rating, full status history</sub>
</p>
<p align="center">
  <img src="docs/assets/release-1.0/d-reports.png" width="820"><br>
  <sub>Reports: orders and revenue for a period, by city and service</sub>
</p>

How the built screens differ from the designs, and why: [design review](docs/05-testing/design-review.md).

## Features (Release 1.0)

**Customer app** (Flutter, iOS tested)
- 📱 Login with phone number and a one-time SMS code; browse as a guest, log in only to book
- 🧹 Catalog: cleaning, pest control and pigeon control, with search in Arabic and English
- 📅 Booking: option and price (VAT included), city and district, date (today + 14 days) and 2-hour slot, cash on service
- 📍 My orders and live tracking: New → Confirmed → On the way → In progress → Completed; cancel while still new
- 🔔 Push notification on each status change, opening the order when tapped
- ⭐ Rate a completed order (stars and a comment)
- 🌐 Arabic (right-to-left) and English, with Larger Text support

**Admin dashboard** (Next.js, Arabic)
- 🔐 Email and password login with lockout after 5 wrong attempts
- 🗂️ Orders: filters, search by order number or phone, details with the full history
- 👷 Assign a team (matching category, same city first) and move the status; cancel with a reason; set the final price for "after inspection" services
- 🧾 Services, options and prices; show or hide a service in the app
- 👥 Teams: create, pause, see their ratings
- 📊 Reports: new, in-progress and completed orders and revenue for a period, by city and service

**API** (NestJS, PostgreSQL)
- Order lifecycle as a state machine with optimistic locking and an `Idempotency-Key` on bookings
- Refresh-token rotation with reuse detection, rate limits on login, masked phone numbers in logs
- OpenAPI contract, JSON logs with request IDs, `/health` with a database check

Scope and priorities: [PRD](docs/01-requirements/PRD.md) and [user stories](docs/01-requirements/user-stories.md).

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
| Sprints | [Sprint 1 — Authentication](docs/04-sprints/sprint-01.md) · [Sprint 2 — Catalog & Booking](docs/04-sprints/sprint-02.md) · [Sprint 3 — Order Lifecycle](docs/04-sprints/sprint-03.md) · [Sprint 4 — Admin & Extras](docs/04-sprints/sprint-04.md) · [Sprint 5 — Notifications & Insights](docs/04-sprints/sprint-05.md) · [Sprint 6 — Release 1.0](docs/04-sprints/sprint-06.md) · [Sprint 7 — Privacy & Polish](docs/04-sprints/sprint-07.md) · [Sprint 8 — Faster Dashboard](docs/04-sprints/sprint-08.md) · [Sprint 9 — Security & Speed](docs/04-sprints/sprint-09.md) · [Sprint 10 — Map & Welcome](docs/04-sprints/sprint-10.md) · [Sprint 11 — Team Card & Safety Net](docs/04-sprints/sprint-11.md) |
| Testing | [Release 1.0 test plan and results](docs/05-testing/test-plan.md) · [Design review](docs/05-testing/design-review.md) · [Security review](docs/05-testing/security-review.md) · [Load test](docs/05-testing/load-test.md) |
| Operations | [Staging setup](docs/06-operations/staging-setup.md) · [Backups](docs/06-operations/backups.md) · [Error tracking](docs/06-operations/error-tracking.md) · [Going live checklist](docs/06-operations/going-live.md) |
| Decisions | [ADR-0001 Record decisions](docs/adr/0001-record-architecture-decisions.md) · [ADR-0002 Tech stack](docs/adr/0002-technology-stack.md) · [ADR-0003 Modular monolith](docs/adr/0003-modular-monolith.md) · [ADR-0004 Authentication](docs/adr/0004-authentication.md) · [ADR-0005 Monorepo & workflow](docs/adr/0005-monorepo-and-workflow.md) · [ADR-0006 Mobile architecture](docs/adr/0006-mobile-app-architecture.md) · [ADR-0007 Majors for 1.0](docs/adr/0007-dependency-majors-for-release-1.md) · [ADR-0008 Staging hosting](docs/adr/0008-staging-hosting.md) · [ADR-0009 Map](docs/adr/0009-map-provider.md) · [ADR-0010 Backups](docs/adr/0010-database-backups.md) · [ADR-0011 Error tracking](docs/adr/0011-error-tracking.md) |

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
npm run db:seed -w apps/api               # admin (ADMIN_EMAIL / ADMIN_PASSWORD), cities, catalog, teams
npm run db:seed:demo -w apps/api          # optional: 2 demo customers and 6 orders
npm run dev:api                           # http://localhost:3000/api/v1/health
npm run dev:dashboard                     # http://localhost:3001
```

Customer app on the iOS simulator (it calls `http://localhost:3000/api/v1`):

```bash
cd apps/mobile && flutter pub get && flutter run
```

Log in with any Saudi mobile number (for example `0500000001`, the demo customer): the code is printed in the API's log. Push notifications on the simulator: [apps/mobile/README.md](apps/mobile/README.md#push-notifications-on-the-simulator-demo).

Tests: `npm test -w apps/api` (unit), `npm run test:e2e -w apps/api` (uses its own `altamayoz_test` database, created and migrated automatically, so your dev data is never wiped), `npm test -w apps/dashboard`, `flutter test` in `apps/mobile`.

Workflow, branching and commit conventions: [CONTRIBUTING.md](CONTRIBUTING.md).

## Known limitations

Release 1.0 is a portfolio release, run as a **demo**: nothing here takes real bookings.

- **Android is not tested** (no Android SDK on the development machine), and push notifications are built for iOS only.
- **Demo mode:** login codes are printed in the API log (no SMS provider) and pushes are sent to the simulator by hand (no Firebase or Apple developer account).
- **Cash only:** online payment (US-08) is in the backlog.
- **The map is for iPhone only:** Android needs its own ([ADR-0009](docs/adr/0009-map-provider.md)). Without it, booking uses the typed address.
- **Dashboard in Arabic only.**
- The privacy policy and terms are [drafts](docs/06-operations/legal-texts.md), not approved by a lawyer.
- Unexpected errors in the API and dashboard go to Sentry, without personal data ([how](docs/06-operations/error-tracking.md)). The mobile app is not connected yet.
- Staging has a daily encrypted [backup](docs/06-operations/backups.md). What production needs is listed in the [going-live checklist](docs/06-operations/going-live.md).

## Roadmap

- [x] **Phase 1a** — Requirements: PRD, user stories, NFRs, glossary
- [x] **Phase 1b** — Technical design: architecture, ERD, API contract (OpenAPI), ADRs
- [x] **Phase 1c** — UI/UX design: 18 high-fidelity screens (Google Stitch) + design tokens
- [x] **Phase 2** — Setup: monorepo, Docker, CI/CD, branch protection, [project board](https://github.com/users/aliwael11/projects/2)
- [x] **Phase 3** — Sprints: API → mobile app → dashboard
  - [x] [Sprint 1](docs/04-sprints/sprint-01.md) — Authentication: OTP login, profile, logout, admin login
  - [x] [Sprint 2](docs/04-sprints/sprint-02.md) — Catalog & booking: browse services, details, book with cash
  - [x] [Sprint 3](docs/04-sprints/sprint-03.md) — Order lifecycle: my orders, tracking, cancel, admin orders table and details
  - [x] [Sprint 4](docs/04-sprints/sprint-04.md) — Admin: teams, assignment, status changes, catalog management
  - [x] [Sprint 5](docs/04-sprints/sprint-05.md) — Notifications, ratings, reports
- [x] **Phase 4** — [Sprint 6](docs/04-sprints/sprint-06.md), Release 1.0
  - [x] Test plan, local run and fixes; going-live checklist
  - [x] Staging deployment (demo mode), test run on staging
  - [x] Screen recording, review and retrospective
- [ ] **Release 1.1**
  - [x] [Sprint 7](docs/04-sprints/sprint-07.md) — Privacy policy, account deletion, order-flow polish
  - [x] [Sprint 8](docs/04-sprints/sprint-08.md) — Faster dashboard: key numbers, assigning from the table, visual polish
  - [x] [Sprint 9](docs/04-sprints/sprint-09.md) — Security review, API speed, and Next.js 16 for the dashboard
  - [x] [Sprint 10](docs/04-sprints/sprint-10.md) — Pick the location on a map, and welcome screens
  - [x] [Sprint 11](docs/04-sprints/sprint-11.md) — Call the team, daily backups, and error tracking

## License
TBD

---

*Portfolio project. All business data (prices, customers, teams) is sample data.*
