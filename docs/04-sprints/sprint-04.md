# Sprint 4 — Admin & Extras

| Field | Value |
|---|---|
| Dates | 2027-01-15 → 2027-01-28 (2 weeks) |
| Milestone | [Sprint 4 — Admin & Extras](https://github.com/aliwael11/home-services-platform/milestone/4) |
| Board | [AL TAMAYOZ — Release 1.0](https://github.com/users/aliwael11/projects/2) |

## Sprint goal
> An admin can run the whole operation from the dashboard: manage teams, assign each new order to a matching team, move it through its lifecycle to completion, and keep the service catalog and prices up to date. With this sprint every *Must* story of Release 1.0 is done.

## Planning decisions (2026-12-04)

| Decision | Choice | Why |
|---|---|---|
| Capacity | **Commit 15 points**: all remaining *Must* stories. US-21 rating as stretch | Velocity is 11 → 13 → 14. 15 is one point above the best so far, but these stories reuse patterns that already exist: admin CRUD, `changeStatus`, and the D2/D3 pages. |
| Order of work | **US-19 → US-14 → US-15**, then US-17 and US-18 | Each one needs the one before it (Sprint 3 retro). Catalog work is independent and can fill gaps. |
| US-15 scope | Includes **`PATCH /admin/orders/{id}/price`** | BR-07: inspection-priced orders cannot be completed without a final price, so the story is not usable without it. |
| Should / Could stories | US-20 notifications and US-22 overview go to a **new Sprint 5**. US-21 rating is stretch here and moves to Sprint 5 if not started | 28 points don't fit one sprint. Sprint 5 closes the *Should* list before Phase 4 (testing, deployment, demo). |
| Dashboard language | **Arabic only for Release 1.0** | The operations team in Asir works in Arabic. The mobile app stays Arabic + English. An English dashboard can be a later story. This closes the open note from Sprint 3. |
| Stretch rule (Sprint 3 retro) | US-21 only needs `COMPLETED` orders, which US-15 gives in this sprint | A stretch story must not depend on work outside the sprint. |

## Committed scope

| Story | Title | Points |
|---|---|---|
| [US-19](https://github.com/aliwael11/home-services-platform/issues/27) | Manage teams | 3 |
| [US-14](https://github.com/aliwael11/home-services-platform/issues/22) | Assign a team | 3 |
| [US-15](https://github.com/aliwael11/home-services-platform/issues/23) | Update order status | 3 |
| [US-17](https://github.com/aliwael11/home-services-platform/issues/25) | Manage services and options | 5 |
| [US-18](https://github.com/aliwael11/home-services-platform/issues/26) | Show or hide a service | 1 |
| | **Total committed** | **15** |
| [US-21](https://github.com/aliwael11/home-services-platform/issues/29) | Rate a completed order *(stretch)* | 3 |

## Task breakdown

### US-19 · Manage teams
- [x] API: `teams` table and migration (name, category, home city, active flag) and `orders.team_id` (nullable FK, indexed)
- [x] API: `GET /admin/teams` with active and completed order counts; `POST /admin/teams`; `PATCH /admin/teams/{id}` (edit, deactivate)
- [x] API: seed a few sample teams for local runs
- [x] WEB: teams page (D5): team cards with category, city and counts; add/edit form; active toggle; the "الفرق" sidebar link goes live

### US-14 · Assign a team
- [x] API: `POST /admin/orders/{id}/assign` with `teamId` and `version`. `NEW` → `CONFIRMED` with its history row in one conditional write (status + version); re-assign while `CONFIRMED` keeps the status
- [x] API: `422` for a team of another category (BR-04) or an inactive team; `409 ORDER_VERSION_CONFLICT` when `version` is stale
- [x] API: `team` filled in on order responses (customer and admin); the `teamId` filter on `GET /admin/orders` (400 until now)
- [x] WEB: team dropdown on D3 (matching category only, the order's city first), team column and filter on D2
- [x] MOB: tracking screen shows the team name once confirmed

### US-15 · Update order status
- [x] API: `POST /admin/orders/{id}/status` with `status`, `version` and `reason`. Uses the same `changeStatus` and the lifecycle (`409 ORDER_INVALID_TRANSITION`). A reason is required to cancel
- [x] API: `PATCH /admin/orders/{id}/price` (final price). `COMPLETED` refused with `422 ORDER_PRICE_REQUIRED` while the price is `null` (BR-07)
- [x] WEB: on D3, buttons for the allowed next states only; cancel with a reason; a final-price field when needed; a clear message when someone else changed the order first

### US-17 · Manage services and options
- [x] API: `GET/POST /admin/services`, `PATCH/DELETE /admin/services/{id}`, `POST/PATCH/DELETE …/options/{id}`. Deleting soft-deletes (`deleted_at`); price changes never touch existing orders (BR-03)
- [x] WEB: services and pricing page (D4): services grouped by category, options with price or "after inspection", add/edit forms (Arabic + English names)

### US-18 · Show or hide a service
- [x] API: `is_visible` through `PATCH /admin/services/{id}`; hidden services disappear from `GET /services` at once and can't be booked (BR-06)
- [x] WEB: visibility toggle on D4

### US-21 · Rate a completed order (stretch)
- [ ] API: `POST /orders/{id}/rating` once per `COMPLETED` order (1–5 stars and a comment); rating shown on admin order and team average
- [ ] MOB: rate from the tracking screen of a completed order
- [ ] WEB: rating on D3 and the team average on D5

## Definition of Done
Same as before: the [Definition of Done](../01-requirements/user-stories.md#definition-of-done-applies-to-every-story) for every story. Before each PR is merged, run it by hand against the local API: the iOS simulator for mobile, the browser for the dashboard.

## Risks
| Risk | Mitigation |
|---|---|
| Two admins change the same order at once | Every admin write sends `version`; the update is conditional on it, and the loser gets `409 ORDER_VERSION_CONFLICT` with a "reload" message in the dashboard. |
| A team of the wrong category gets the order | BR-04 checked in the API (not only the dropdown), with e2e tests for a wrong category and an inactive team. |
| Editing a price changes old orders | Orders keep a copy of the price since Sprint 2 (BR-03); an e2e test edits an option and reads an old order. |
| Deleting a service breaks old orders and the customer's history | Soft delete only; e2e test that a deleted option's order still shows its service and option names. |
| First dashboard forms (until now the dashboard only reads) | Server actions with zod validation, the same pattern as login; show API error codes as Arabic messages from `messages.ts`. |

## Sprint review

**Goal met.** All 5 committed stories (15 points, every remaining *Must* of Release 1.0) are done, merged to `main` and closed. The stretch story US-21 (rating, 3 points) was not started and moves to Sprint 5, as the plan said it would. As in the earlier sprints, the work finished on 2026-12-04, before the planned window, so the dates above show the plan.

### What was delivered
| Area | Pull requests | Tests |
|---|---|---|
| US-19 teams: API and the teams page (D5) | [#63](https://github.com/aliwael11/home-services-platform/pull/63), [#64](https://github.com/aliwael11/home-services-platform/pull/64) | |
| US-14 assign a team: API, D3 dropdown, D2 team column and filter, team name on mobile tracking | [#65](https://github.com/aliwael11/home-services-platform/pull/65), [#66](https://github.com/aliwael11/home-services-platform/pull/66) | Mobile total: 68 (was 66) |
| US-15 status and final price: API and D3 buttons | [#67](https://github.com/aliwael11/home-services-platform/pull/67), [#68](https://github.com/aliwael11/home-services-platform/pull/68) | |
| US-17 / US-18 catalog: API and the services page (D4) | [#69](https://github.com/aliwael11/home-services-platform/pull/69), [#70](https://github.com/aliwael11/home-services-platform/pull/70) | API total: 146 unit + 264 e2e (was 146 + 139). Dashboard total: 121 (was 69) |

### Demo (done by hand against the local API)
- **Teams (D5):** five seeded teams with their workload. A paused team stays on its old orders but can't be chosen for new ones.
- **One order, start to finish (D3):**
  - `TM-1003` is assigned to "فريق التنظيف 1". The dropdown only offers active cleaning teams, the order's city first, and assigning confirms the order.
  - The customer sees the team on the tracking screen (iOS simulator).
  - The buttons offer only the next allowed step. `TM-1005` went "في الطريق" → "جاري التنفيذ".
- **BR-07 on `TM-1007`:** the order is priced after inspection, so "إكمال الطلب" stays disabled until a final price is set. `٣٥٠٫٥٠` is accepted as 350.50 SAR with the VAT split, and then the order completes.
- **Cancel:** an empty reason is refused. With a reason, the order is cancelled and the reason shows in the history and to the customer.
- **Two admins at once:** a change made from another session gives "غيّر شخص آخر هذا الطلب للتو" with a refresh button. The API gives one `200` and one `409` in every parallel e2e test (assign, status, option delete).
- **Catalog (D4):**
  - Hiding carpet cleaning removes it from the customer list at once, and showing it again brings it back.
  - A new price reaches the customer list, while old orders keep theirs (BR-03, e2e).
  - A new service in pigeon control: a taken slug is shown next to its field. The last option can't be deleted, and deleting the service asks to confirm.

### Not done / moved
- **US-21 rate a completed order (stretch, 3 pts): moved to Sprint 5** ([#29](https://github.com/aliwael11/home-services-platform/issues/29)). The Product Owner chose to close the sprint once the Musts were done. Sprint 5 now holds US-20, US-21 and US-22.
- **Dependabot majors:** still not handled. This is the third sprint in a row (see actions).

### Velocity
| Sprint | Committed | Done |
|---|---|---|
| 1 | 11 | 11 |
| 2 | 13 | 13 |
| 3 | 14 | 14 |
| 4 | 15 | 15 |

## Retrospective

### What went well
- **The order of work held.** US-19 → US-14 → US-15 (Sprint 3 action) meant each story had what it needed when it started. No story was blocked, and the stretch story was moved by a rule written at planning, not by surprise.
- **One concurrency pattern for every admin write.** Assign, status, final price and option delete are all conditional writes (status + `version`, or a row lock). Each has an e2e test that fires two requests at once and expects one winner.
- **No second copy of the lifecycle.** The D3 buttons come from the API's `allowedTransitions`, so the dashboard can't offer a step the API would refuse.
- **API first, then UI, in separate PRs.** Each PR was small enough to check by hand in one sitting.
- **Manual runs still found real bugs:**
  - an old error that stayed after "refresh"
  - deleting a service in one click, with no confirm
  - an English name breaking the order of an Arabic line
  - the OpenAPI draft disagreeing with the database: slug 80 vs 60 characters, and option PATCH requiring a label

### What didn't go well
- **The API dev server missed new files twice** (`nest --watch`). Manual runs hit old code until it was restarted by hand.
- **The dashboard has no Prettier config.** Running Prettier with its default (80 columns) re-wrapped lines nobody had touched. It was caught before the commit, but the Sprint 3 action ("format only the files you changed") isn't enough on its own.
- **The Phase 1 OpenAPI draft drifted from the schema.** Its limits were written before the Prisma columns existed, and the gaps only showed up while building US-17.
- **The Dependabot majors** (Next 16, NestJS 12, ESLint 10) are still open after three sprints of "one group at a time".

### Actions for Sprint 5
| Action | Why |
|---|---|
| Add a Prettier config to the dashboard (`printWidth: 120`) matching the existing code | The tool should produce the house style by itself |
| When a DTO is written, check its limits against the Prisma column, and update OpenAPI in the same PR | Stops the spec drifting from the database |
| Restart the API dev server before each manual run, and look into why `nest --watch` misses new files | Manual checks must run the code under review |
| Plan US-21 first in Sprint 5: it only needs `COMPLETED` orders, which exist now | It was ready, only out of capacity |
| Give the Dependabot majors their own task in Sprint 5 planning, with a time box, or decide to stay on the current majors for Release 1.0 | Three sprints of carrying it means it needs a decision, not a reminder |
