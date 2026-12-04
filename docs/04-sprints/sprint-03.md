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

### US-15 · Update order status (stretch)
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

## Review & retrospective
*Filled in at the end of the sprint.*
