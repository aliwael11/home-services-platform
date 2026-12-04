# Sprint 5 — Notifications & Insights

| Field | Value |
|---|---|
| Dates | 2027-01-29 → 2027-02-11 (2 weeks) |
| Milestone | [Sprint 5 — Notifications & Insights](https://github.com/aliwael11/home-services-platform/milestone/5) |
| Board | [AL TAMAYOZ — Release 1.0](https://github.com/users/aliwael11/projects/2) |

## Sprint goal
> Close the loop with the customer and give the admin the big picture. Customers rate the work once it is done and get a push notification at every status change. Admins see ratings per order and team, plus the numbers for any period on the overview page. With this sprint every *Should* story of Release 1.0 is done, and Phase 4 (testing, deployment, demo) can start.

## Planning decisions (2026-12-04)

| Decision | Choice | Why |
|---|---|---|
| Capacity | **Commit 13 points**: US-21, US-20 and US-22. No stretch | Velocity is 11 → 13 → 14 → 15. 13 points sits below the trend and leaves room for the retro chores and the ADR. |
| Order of work | **US-21 → US-20 → US-22** | US-21 was ready last sprint and only needs `COMPLETED` orders (Sprint 4 retro). US-20 has the most unknowns, so it starts while there is still time to adjust. US-22 only reads data that already exists. |
| US-20 scope | **The full pipeline, with real sending switched on at deployment.** A `PushSender` port with a `NoopPushSender` (logs the message) for local runs and tests, and an `FcmPushSender` turned on by environment settings in Phase 4 | Real pushes need a Firebase project and an Apple Developer APNs key, which come with deployment. Everything else (device tokens, the trigger on each status change, the preferred-language text, opening the order on tap) is built and tested now. |
| How to demo US-20 | Tapping a push opens `/orders/{id}`, shown on the iOS simulator with `xcrun simctl push` | The simulator accepts a push payload from a file, with no APNs account. |
| Dependabot majors | **Stay on Next 15, NestJS 11 and ESLint 9 for Release 1.0** ([ADR-0007](../adr/0007-dependency-majors-for-release-1.md)). Majors of those groups are ignored in `dependabot.yml` until after the release; minor and patch updates keep coming | Closes the Sprint 4 retro action with a decision instead of a fourth reminder. |
| Retro chores first | Dashboard `.prettierrc` (`printWidth: 120`) lands with the first US-21 PR; DTO limits are checked against Prisma and OpenAPI in every API PR; the API dev server is restarted before each manual run | Sprint 4 retro actions. |

## Committed scope

| Story | Title | Points |
|---|---|---|
| [US-21](https://github.com/aliwael11/home-services-platform/issues/29) | Rate a completed order | 3 |
| [US-20](https://github.com/aliwael11/home-services-platform/issues/28) | Status notifications | 5 |
| [US-22](https://github.com/aliwael11/home-services-platform/issues/30) | Operations overview | 5 |
| | **Total committed** | **13** |

## Task breakdown

### Chores (Sprint 4 retro)
- [x] Dashboard `.prettierrc` with `printWidth: 120`; check that it leaves the current files unchanged
- [ ] Look into why `nest --watch` misses new files; document the fix or the workaround in the API README

### US-21 · Rate a completed order
- [x] API: `ratings` table and migration (one per order: unique `order_id`, stars 1–5, optional comment up to 1000 characters)
- [x] API: `POST /orders/{id}/rating`. Only the order's customer, only when `COMPLETED`; a second rating gets `409`. The rating is added to the customer's and the admin's order responses
- [x] API: the team's average rating and rating count on `GET /admin/teams`
- [x] MOB: rate from the tracking screen of a completed order (stars and an optional comment); after sending, the screen shows the rating instead of the form
- [x] WEB: the rating on D3 and the team average on D5

### US-20 · Status notifications
- [x] API: `devices` table and migration (token, platform `IOS`/`ANDROID`, user, last seen); `POST /me/devices`, idempotent (`204`); a token moves to the new user when someone else signs in on the same phone
- [x] API: a `PushSender` port, `NoopPushSender` (logs) and `FcmPushSender` chosen by environment settings; invalid tokens reported by FCM are deleted
- [x] API: a `NotificationsService` called after each status change by an admin (assign, status; not the customer's own cancel), with the text in the customer's preferred language (Arabic or English) and the order id in the payload. Sending never fails or slows the status change
- [x] MOB: ask for notification permission after sign-in, register the token with `POST /me/devices` (a placeholder token until Firebase is set up in Phase 4)
- [x] MOB: tapping a notification opens `/orders/{id}`, also when the app was closed; demoed with `xcrun simctl push`

### US-22 · Operations overview
- [ ] API: `GET /admin/stats?dateFrom&dateTo`: new, in-progress and completed counts, revenue from completed orders (final price, or the quoted price when there is none), and breakdowns by city and by service, all in halalas
- [ ] WEB: overview page (D6): period picker (this week, this month, custom), KPI cards and the two breakdown tables; the "التقارير" sidebar link goes live

## Definition of Done
Same as before: the [Definition of Done](../01-requirements/user-stories.md#definition-of-done-applies-to-every-story) for every story. Before each PR is merged, restart the API dev server and run the change by hand against the local API: the iOS simulator for mobile, the browser for the dashboard.

## Risks
| Risk | Mitigation |
|---|---|
| Real pushes can't be tested before Firebase and APNs exist | Everything up to the sender is tested now: e2e tests check that the right message, in the right language, reaches the `PushSender` for each status change. The simulator demo covers the tap. Real sending is a Phase 4 checklist item. |
| A failing push breaks or slows a status change | Notifications run after the status write has committed, and their errors are logged, never returned to the admin. An e2e test uses a sender that throws. |
| A customer rates someone else's order, or rates twice | Ownership and status are checked in the API; the unique `order_id` makes a second rating impossible even under parallel requests (e2e). |
| Revenue numbers disagree with the orders list | Revenue rules (final price first, quoted price otherwise; only `COMPLETED` orders) are written once in the API and covered by e2e tests with known totals. |
| Staying on older majors misses fixes | Minor and patch updates still arrive weekly (ADR-0007); majors are planned after the release. |
