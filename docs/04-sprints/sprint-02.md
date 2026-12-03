# Sprint 2 — Service Catalog & Booking

| Field | Value |
|---|---|
| Dates | 2026-12-18 → 2026-12-31 (2 weeks) |
| Milestone | [Sprint 2 — Catalog & Booking](https://github.com/aliwael11/home-services-platform/milestone/2) |
| Board | [AL TAMAYOZ — Release 1.0](https://github.com/users/aliwael11/projects/2) |

## Sprint goal
> A customer can browse the services without logging in, see each service's options and prices, and book one with cash payment at a valid date and time. The order is saved with status `NEW` and a human-friendly number.

## Planning decisions (2026-12-03)

| Decision | Choice | Why |
|---|---|---|
| Capacity | **Commit 13 points**, map pin as stretch | Sprint 1 velocity was 11 points. Booking (8 pts) is the largest story so far. |
| US-08 Online payment | **Moved out of this sprint** (back to the backlog) | Needs a payment gateway first (PRD Q4). Booking ships with cash; `ONLINE` is refused until then. |
| VAT (PRD Q1) | **Displayed prices include 15% VAT** | The customer sees the final price. |
| Time slots (PRD Q5) | **8 AM – 8 PM, 2-hour slots, every day** (6 slots) | PRD draft. Kept in config so the business can change it without a migration. |

## Committed scope

| Story | Title | Points |
|---|---|---|
| [US-04](https://github.com/aliwael11/home-services-platform/issues/10) | Browse services by category | 3 |
| [US-05](https://github.com/aliwael11/home-services-platform/issues/12) | View service details and options | 2 |
| [US-06](https://github.com/aliwael11/home-services-platform/issues/13) | Book a service (cash) | 8 |
| | **Total committed** | **13** |
| [US-07](https://github.com/aliwael11/home-services-platform/issues/14) | Pick location on map *(stretch)* | 5 |

Plus the technical actions agreed in the [Sprint 1 retrospective](sprint-01.md#actions-for-sprint-2), done first because they make the rest of the sprint safer.

## Task breakdown

### Sprint 1 follow-ups (technical tasks)
- [x] e2e tests run on a separate `altamayoz_test` database, never the dev one
- [x] Per-IP rate limit has an e2e test; API trusts the proxy header from the dashboard (`trust proxy`)
- [x] Mobile: bundle IBM Plex Sans Arabic as an asset (works offline on first launch)
- [x] Dependabot: the open major PR handled: #34 (`cupertino_icons` 2.0) superseded by removing the unused package. The grouped NestJS 12 / Next 16 / ESLint 10 PRs have not been opened by Dependabot yet; handle them one group at a time when they arrive.

### US-04 · Browse services
- [x] API: `cities`, `services`, `service_options` tables (migration, CHECK `price_halalas >= 0`, soft delete)
- [x] API: seed all Asir cities and the full catalog (PRD §5.1) with sample prices
- [x] API: `GET /cities`, `GET /services?category=&q=` (public; only visible, not deleted; search in Arabic and English)
- [x] MOB: home (M4) with category chips, search box and service cards; works without login

### US-05 · Service details
- [x] API: `GET /services/{id}` (404 for hidden or deleted)
- [x] MOB: service details (M5): description, options, price or "Priced after inspection", estimated total

### US-06 · Book a service
- [x] API: `orders` and `order_status_history` tables, order numbers from a sequence starting at 1001
- [x] API: `GET /time-slots?date=` applying BR-01 (today + 14 days) and BR-02 (2 hours ahead), in `Asia/Riyadh`
- [x] API: `POST /orders` with `Idempotency-Key`: price copied from the option (BR-03), `null` for "after inspection" (BR-07), first history row, cash only
- [x] MOB: booking details (M6): city, district, address, date (15 days), slot, notes; validation
- [x] MOB: review (M7, cash) and success (M8) with the order number
- [x] MOB: "Book" while logged out → login → back to the same booking
- [x] MOB: one idempotency key per booking attempt, reused on retry after a network error

### US-07 · Map pin (stretch)
- [ ] MOB: pick a pin on an OpenStreetMap map (`flutter_map`, no API key); typing the address still works without location permission
- [ ] API: `latitude` / `longitude` validated (inside Saudi Arabia) and saved on the order

## Definition of Done
Same as Sprint 1: the [Definition of Done](../01-requirements/user-stories.md#definition-of-done-applies-to-every-story) for every story, plus a manual run on the iOS simulator against the local API before the PR is merged.

## Risks
| Risk | Mitigation |
|---|---|
| Time-zone bugs in slots (server in UTC, business in Riyadh) | All slot rules computed in `Asia/Riyadh`; unit tests with a fixed clock around midnight and the 2-hour rule. |
| Duplicate orders on flaky networks | `UNIQUE(customer_id, idempotency_key)` in the database, not only a check in code; e2e test that sends the same key twice. |
| Sample prices look real | Seed data is clearly marked as sample in the README and seed file. |

## Sprint review

**Goal met.** All 3 committed stories (13 points) and the 4 Sprint 1 follow-ups are done, merged to `main` and closed. The stretch story US-07 (map pin, 5 points) was not started and goes back to the backlog. As in Sprint 1, the work finished on 2026-12-04, before the planned window, so the dates above show the plan.

### What was delivered
| Area | Pull requests | Tests |
|---|---|---|
| Sprint 1 follow-ups | [#48](https://github.com/aliwael11/home-services-platform/pull/48) (test DB, per-IP limit, trust proxy), [#49](https://github.com/aliwael11/home-services-platform/pull/49) (bundled font), [#50](https://github.com/aliwael11/home-services-platform/pull/50) (unused `cupertino_icons`) | |
| API: catalog and cities (US-04, US-05) | [#51](https://github.com/aliwael11/home-services-platform/pull/51) | |
| Mobile: home and service details (M4, M5) | [#52](https://github.com/aliwael11/home-services-platform/pull/52) | |
| API: time slots and orders (US-06) | [#53](https://github.com/aliwael11/home-services-platform/pull/53) | API total: 51 unit + 91 e2e (was 28 + 48) |
| Mobile: booking (M6, M7, M8) | [#54](https://github.com/aliwael11/home-services-platform/pull/54) | Mobile total: 50 (was 20) |

### Demo (done by hand against the local API)
- **Guest browsing:** the app opens on the home screen without login; category chips and Arabic/English search filter the 13 sample services; "priced after inspection" shows for pigeon control.
- **Booking:** guest taps "Book now" → login with phone + OTP → back on the same booking screen → Abha, tomorrow 10:00 → review (cash, 200 SAR incl. VAT) → success with order number `TM-1002`.
- **Safety checks:** sending the same `Idempotency-Key` twice returns the first order (200) instead of a new one; a full slot is disabled in the app and refused by the API; slots today start at least 2 hours from now (Riyadh time).

### Not done / moved
- **US-07 map pin (stretch, 5 pts):** not started. Back to the backlog for Sprint 3 planning.
- **Dependabot majors (NestJS 12, Next 16, ESLint 10):** Dependabot has not opened the grouped PRs yet. Still handled one group at a time when they arrive.

### Velocity
| Sprint | Committed | Done |
|---|---|---|
| 1 | 11 | 11 |
| 2 | 13 | 13 |

## Retrospective

### What went well
- **Sprint 1 actions paid off.** The separate `altamayoz_test` database meant e2e runs never wiped the dev data used for the simulator demos.
- **Rules as pure functions with an injectable clock.** Time-slot rules (BR-01, BR-02) are tested at fixed times around midnight and the 2-hour limit, with no flaky "now".
- **Duplicates blocked in the database, not only in code.** The unique constraint on `(customer_id, idempotency_key)` also covers two parallel requests with the same key.
- **Manual runs still find what tests miss**, again: the booking error hidden at the bottom of a long list, the success screen redirecting away, and the guest not returned to the booking after login. Each one got a widget test after the fix.

### What didn't go well
- **go_router redirect after login.** The redirect after OTP runs for the base page under the pushed login screens (`/home`), not for `/otp`, so the remembered booking page was never used. It took a few attempts to find; a widget test now covers it.
- **Riverpod "modify a provider during build"** when starting the booking from a listener with `fireImmediately`. Fixed by deferring the start to a microtask.
- **Small surprises in libraries:** Prisma `contains` does not escape `%` and `_` in search, and the validation error code is `IS_LENGTH`, not `LENGTH`. Both found by tests, but only after the first try.

### Actions for Sprint 3
| Action | Why |
|---|---|
| Write the widget test for each navigation flow (login → back, deep links) before wiring the router | Router bugs were the slowest to find this sprint |
| Keep business rules (order lifecycle, BR-xx) as pure functions with a fixed clock in tests | Worked well for slots; the order lifecycle is next |
| Decide on US-07 (map) at Sprint 3 planning, together with order tracking and the dashboard order list | Stretch work should be planned, not squeezed in |
| Handle the Dependabot majors one group at a time when they arrive | Still open from Sprint 1 |
