# Sprint 3 — Order Lifecycle

| Field | Value |
|---|---|
| Dates | 2027-01-01 → 2027-01-14 (2 weeks) |
| Milestone | [Sprint 3 — Order Lifecycle](https://github.com/aliwael11/home-services-platform/milestone/3) |
| Board | [AL TAMAYOZ — Release 1.0](https://github.com/users/aliwael11/projects/2) |

## Sprint goal
> A customer can see their orders, follow each one's progress and cancel it while it is still new. An admin can see all orders in the dashboard, filter them and open the full details and history of any order.

## Planning decisions (2026-12-04)

| Decision | Choice | Why |
|---|---|---|
| Capacity | **Commit 14 points**, US-15 as stretch | Velocity is 11 → 13. The milestone held 20 points, too much for one sprint. |
| US-14 Assign a team | **Moved to Sprint 4**, next to US-19 Manage teams | Assigning needs real teams (name, category, city). Building teams first avoids throw-away seed data. |
| US-15 Update order status | **Stretch** | Without team assignment, orders cannot reach `CONFIRMED` by the normal path yet. The state machine is still built as a pure function this sprint (it is needed for cancel). |
| US-07 Map pin | **Stays in the backlog** | A *Should*. Revisited once the *Must* stories for Release 1.0 are done. |

## Committed scope

| Story | Title | Points |
|---|---|---|
| [US-09](https://github.com/aliwael11/home-services-platform/issues/17) | See my orders | 3 |
| [US-10](https://github.com/aliwael11/home-services-platform/issues/18) | Track order status | 2 |
| [US-11](https://github.com/aliwael11/home-services-platform/issues/19) | Cancel my order | 2 |
| [US-13](https://github.com/aliwael11/home-services-platform/issues/21) | View and filter orders (admin) | 5 |
| [US-16](https://github.com/aliwael11/home-services-platform/issues/24) | View order details (admin) | 2 |
| | **Total committed** | **14** |
| [US-15](https://github.com/aliwael11/home-services-platform/issues/23) | Update order status *(stretch)* | 3 |

## Task breakdown

### Shared: order lifecycle
- [x] API: state machine from [PRD §6.3](../01-requirements/PRD.md#63-order-lifecycle-state-machine) as a pure function (`canTransition(from, to, actor)`), unit-tested for every pair
- [x] API: one `changeStatus` use case that checks the transition, updates the order and writes `order_status_history` in one transaction; `409 ORDER_INVALID_TRANSITION` otherwise

### US-09 · See my orders
- [x] API: `GET /orders` for the logged-in customer, newest first, paginated; never another customer's orders
- [x] MOB: "My Orders" (M9) replaces the placeholder: service, date, time, city, status chip; empty state; pull to refresh

### US-10 · Track order status
- [x] API: `GET /orders/{id}` with status history (`404` for someone else's order, not `403`, so IDs are not leaked)
- [x] MOB: order tracking (M10): progress tracker New → Confirmed → On the way → In progress → Completed; "Cancelled" with the reason

### US-11 · Cancel my order
- [x] API: `POST /orders/{id}/cancel` with an optional reason; only `NEW` (BR-05), otherwise `409`
- [x] MOB: cancel button only on `NEW` orders, with a confirmation dialog; list and details refresh after cancel

### US-13 · View and filter orders (admin)
- [x] API: `GET /admin/orders` with filters (status, city, category, date range), search by order number or phone, pagination
- [x] WEB: orders page (D2): table, filters in the URL query (shareable links), new orders highlighted, Arabic and English
  - Note: the dashboard UI is Arabic only for now; services and cities carry both names in the API, so an English toggle can come later without API changes.

### US-16 · View order details (admin)
- [x] API: `GET /admin/orders/{id}`: customer, address, notes, price, payment, team (empty until Sprint 4), full history with who changed what
- [x] WEB: order details page (D3)

### US-15 · Update order status (stretch, moved to Sprint 4)
- [ ] API: `POST /admin/orders/{id}/status` using the same `changeStatus`; cancel requires a reason; `COMPLETED` blocked while the price is `null` (BR-07)
- [ ] WEB: status buttons offering only the allowed next states

## Definition of Done
Same as before: the [Definition of Done](../01-requirements/user-stories.md#definition-of-done-applies-to-every-story) for every story, plus a manual run against the local API (iOS simulator for mobile, browser for the dashboard) before the PR is merged.

## Risks
| Risk | Mitigation |
|---|---|
| A customer reads another customer's order | The customer ID comes from the token, never the request; e2e tests with two customers for list, details and cancel. |
| Admin cancels and customer cancels at the same time | Status update is conditional on the current status (`WHERE status = 'NEW'`), so only one wins; the other gets `409`. |
| Slow admin table as orders grow | Paginate from the start. Indexes on `(status, scheduled_date)` and `city_id` exist since Sprint 2; add more only where a query plan shows the need. |
| Router bugs (Sprint 2 retro) | Write the navigation widget tests (list → details → back, deep link to an order) before wiring the routes. |

## Sprint review

**Goal met.** All 5 committed stories (14 points) are done, merged to `main` and closed. The stretch story US-15 (update order status, 3 points) was not started and moves to Sprint 4 (see below). As in the earlier sprints, the work finished on 2026-12-04, before the planned window, so the dates above show the plan.

### What was delivered
| Area | Pull requests | Tests |
|---|---|---|
| API: order lifecycle, my orders, tracking, cancel (US-09, US-10, US-11) | [#57](https://github.com/aliwael11/home-services-platform/pull/57) | |
| Mobile: my orders, tracking, cancel (M9, M10) | [#58](https://github.com/aliwael11/home-services-platform/pull/58) | Mobile total: 66 (was 50) |
| API: admin orders list and details (US-13, US-16) | [#59](https://github.com/aliwael11/home-services-platform/pull/59) | API total: 146 unit + 139 e2e (was 51 + 91) |
| Dashboard: orders table and order details (D2, D3) | [#60](https://github.com/aliwael11/home-services-platform/pull/60) | Dashboard total: 69 (was 23) |

### Demo (done by hand against the local API)
- **Customer, mobile:** "My orders" shows Current and Past tabs; the tracking screen shows each step reached with its time in Riyadh; `TM-1002` is cancelled with the reason "مسافر" and moves to Past. Cancelling again through the API returns `409 ORDER_INVALID_TRANSITION`.
- **Admin, dashboard:** the orders table highlights new orders and the sidebar counts them. Filtering by status gives a clean, shareable link (`/orders?status=NEW`), and search by phone works. The details page shows the customer with call and WhatsApp links, the price split into VAT, the next allowed steps, and the history with who did what (the customer's cancel and its reason). An unknown order shows "not found".

### Not done / moved
- **US-15 update order status (stretch, 3 pts): moved to Sprint 4.** By the PRD lifecycle an order becomes `CONFIRMED` only when a team is assigned (US-14, Sprint 4). Built now, only "cancel" would be usable. The Product Owner chose to close the sprint instead of bending the rule. Sprint 4 order: teams (US-19), then assign (US-14), then status (US-15). BR-07 also needs the "set final price" endpoint (`PATCH /admin/orders/{id}/price`), which goes with US-15.
- **Dashboard in English:** the D2 task asked for Arabic and English, but the dashboard is Arabic only for now. The API already returns both names, so this needs no API change.
- **Dependabot majors:** still no grouped PRs opened.

### Velocity
| Sprint | Committed | Done |
|---|---|---|
| 1 | 11 | 11 |
| 2 | 13 | 13 |
| 3 | 14 | 14 |

## Retrospective

### What went well
- **One lifecycle, used everywhere.** The state machine is a pure function, tested for every pair of statuses. The customer cancel uses it, and the admin details use it for the "next allowed steps". `changeStatus` updates only if the status is still the one read, so two cancels at once give one success and one `409`.
- **Navigation tests first (Sprint 2 action).** The list → details → back and deep link tests were written before the routes. No router bug turned up in the manual run this time.
- **Filters in the URL, pages on the server.** The dashboard pages need no client JavaScript except the error retry. A filtered view is a link you can share, and bad links are cleaned instead of failing.
- **Manual runs still find what tests miss:** order numbers breaking over two lines, the empty fields a GET form adds to the URL, and the dev server breaking after a production build in the same folder.

### What didn't go well
- **Unit specs importing decorated DTOs** failed with `Reflect.getMetadata is not a function`. Fixed by keeping pure helpers (pagination, filters) in their own files, away from class-validator classes.
- **Running Prettier on a whole folder** reformatted `jest-e2e.json`. Force pushes are blocked, so it needed an extra fix-up commit.
- **A stretch story that couldn't be finished.** US-15 depended on US-14, which we had already moved out at planning. It should have moved with it.
- **"Arabic and English" in the D2 task** was not checked against the dashboard, which has been Arabic only since Sprint 1.

### Actions for Sprint 4
| Action | Why |
|---|---|
| Plan US-19 → US-14 → US-15 in that order, with the final-price endpoint inside US-15 | Each one needs the one before it |
| When moving a story out at planning, also move the stories that depend on it | US-15 was stretch work that could not be finished |
| Format only the files you changed, never a whole folder | Avoids touching config files like `jest-e2e.json` |
| Keep class-validator DTOs and pure helpers in separate files | Unit specs can import the helpers safely |
| Decide at Sprint 4 planning: dashboard English as its own story, or Arabic only for Release 1.0 | Make the requirement match what ships |
| Handle the Dependabot majors one group at a time when they arrive | Still open from Sprint 1 |
