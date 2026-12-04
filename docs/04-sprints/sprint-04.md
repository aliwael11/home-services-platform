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
- [ ] WEB: on D3, buttons for the allowed next states only; cancel with a reason; a final-price field when needed; a clear message when someone else changed the order first

### US-17 · Manage services and options
- [ ] API: `GET/POST /admin/services`, `PATCH/DELETE /admin/services/{id}`, `POST/PATCH/DELETE …/options/{id}`. Deleting soft-deletes (`deleted_at`); price changes never touch existing orders (BR-03)
- [ ] WEB: services and pricing page (D4): services grouped by category, options with price or "after inspection", add/edit forms (Arabic + English names)

### US-18 · Show or hide a service
- [ ] API: `is_visible` through `PATCH /admin/services/{id}`; hidden services disappear from `GET /services` at once and can't be booked (BR-06)
- [ ] WEB: visibility toggle on D4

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

## Review & retrospective
*Filled in at the end of the sprint.*
