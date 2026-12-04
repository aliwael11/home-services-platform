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
- [x] API: `GET /admin/stats?dateFrom&dateTo`: new, in-progress and completed counts, revenue from completed orders (final price, or the quoted price when there is none), and breakdowns by city and by service, all in halalas
- [x] WEB: overview page (D6): period picker (this week, this month, custom), KPI cards and the two breakdown tables; the "التقارير" sidebar link goes live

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

## Sprint review

**Goal met, with one correction.** The goal's last sentence was wrong when it was written: two *Should* stories (US-07, US-08) were already in the backlog and were never part of this sprint. All 3 committed stories (13 points) are done, merged to `main` and closed. With them, every *Must* story of Release 1.0 and every *Should* except the two in the backlog (US-07 map pin, US-08 online payment) is built, plus US-22 (a *Could*). One retro chore was not done (below). As in the earlier sprints, the work finished on 2026-12-04, before the planned window, so the dates above show the plan.

### What was delivered
| Area | Pull requests | Tests |
|---|---|---|
| Plan, ADR-0007 (stay on current majors for 1.0), Dependabot ignores | [#72](https://github.com/aliwael11/home-services-platform/pull/72) | |
| US-21 rating: API, mobile M11 sheet, D3 rating card and D5 team average; dashboard `.prettierrc` | [#78](https://github.com/aliwael11/home-services-platform/pull/78), [#79](https://github.com/aliwael11/home-services-platform/pull/79), [#80](https://github.com/aliwael11/home-services-platform/pull/80) | |
| US-20 notifications: device tokens, `PushSender` port (Noop + FCM HTTP v1), trigger on admin status changes; native iOS bridge, registration and tap-to-open on mobile | [#81](https://github.com/aliwael11/home-services-platform/pull/81), [#82](https://github.com/aliwael11/home-services-platform/pull/82) | Mobile total: 85 (was 68) |
| US-22 overview: `GET /admin/stats` and the reports page (D6) | [#83](https://github.com/aliwael11/home-services-platform/pull/83), [#84](https://github.com/aliwael11/home-services-platform/pull/84) | API total: 163 unit + 317 e2e (was 146 + 264). Dashboard total: 134 (was 121) |

### Demo (done by hand against the local API)
- **Rating (US-21):**
  - On the iOS simulator, a completed order (`TM-1005`) shows "قيّم الخدمة". The sheet needs a star before it sends; the comment is optional.
  - After sending, the screen shows the rating instead of the button. A second try gets "قيّمت هذا الطلب من قبل".
  - The admin sees the stars and comment on D3, and D5 shows "★ 4.0 · تقييم واحد" for the team.
- **Notifications (US-20):**
  - A logged-in customer gets the iOS permission prompt. After "Allow", a `device_tokens` row appears for that customer.
  - An admin status change sends the message in the customer's language to the `PushSender` (the dev log, locally).
  - `xcrun simctl push` with the same payload shape:
    - with the app open, the banner shows, and tapping it opens `TM-1004`
    - with the app force-quit, tapping the banner starts the app and opens `TM-1004` after the splash screen
- **Overview (US-22, D6):**
  - Dec 2026 – Jan 2027: 2 in progress, 3 completed, 3 cancelled, revenue 850.50 SAR. Checked against a direct SQL query.
  - "This week" is Sunday 29 Nov – Saturday 5 Dec 2026. An end date before the start shows a message and this month's numbers.
  - Clicking "أبها" opens D2 with the same 2 orders: both pages count by service date.

### Not done / moved
- **Backlog Shoulds, unchanged:** US-07 map pin ([#14](https://github.com/aliwael11/home-services-platform/issues/14)) and US-08 online payment ([#15](https://github.com/aliwael11/home-services-platform/issues/15)), which waits for a payment gateway (Sprint 2 decision). The Product Owner decides at the start of Phase 4 whether either goes into Release 1.0.
- **Real push delivery** needs a Firebase project and an Apple Developer APNs key. It moves to Phase 4, as planned (`PUSH_PROVIDER=fcm` and the `FCM_*` settings; the API refuses `noop` in production).
  - Until then, a simulator registers a stand-in token (`sim-<device id>`), because it gets no APNs token from a build without a developer team.
  - Android has no native push side yet; it comes with Firebase Messaging in Phase 4.
- **Chore: why `nest --watch` misses new files** was not looked into. Restarting the dev server before each manual run (the other half of that action) worked, so it moves to Phase 4 as a small README task.
- **Parts of the D6 mockup** (customer rating, average order value, a category donut, revenue per service) were outside the committed scope. They are noted in [#84](https://github.com/aliwael11/home-services-platform/pull/84) as a possible later story.
- **Device on logout:** a token stays with the last customer who signed in on the phone until someone else signs in there, and then it moves (by design, US-20). Removing it on logout is a small follow-up for Phase 4.
- **Dependabot:** majors outside ADR-0007 are still open: TypeScript 7 ([#77](https://github.com/aliwael11/home-services-platform/pull/77)) and commitlint 21 ([#75](https://github.com/aliwael11/home-services-platform/pull/75), [#76](https://github.com/aliwael11/home-services-platform/pull/76)). The next and react group updates ([#73](https://github.com/aliwael11/home-services-platform/pull/73), [#74](https://github.com/aliwael11/home-services-platform/pull/74)) are also waiting for review.

### Velocity
| Sprint | Committed | Done |
|---|---|---|
| 1 | 11 | 11 |
| 2 | 13 | 13 |
| 3 | 14 | 14 |
| 4 | 15 | 15 |
| 5 | 13 | 13 |

## Retrospective

### What went well
- **The retro actions were done first, and they paid off.**
  - Dashboard `.prettierrc`: no formatting noise in any later PR.
  - The ADR on majors ended a three-sprint reminder with a decision.
  - US-21 went first, as planned, and was done in a day.
- **Ports and adapters again.** `PushSender` works like `SmsSender`. Tests use a fake, local runs log, and the real FCM sender is unit-tested with a fake `fetch` and a real RSA signature, so turning it on in Phase 4 is configuration, not code.
- **Notifications can't hurt a status change.** They run after the write commits, and their errors are logged; an e2e test uses a sender that throws.
- **One date rule for two pages.** Stats count by service date, like the D2 filter, and D6 links into D2 with the same filters, so a number can always be checked against the orders behind it.
- **Manual runs still found real issues:**
  - the M11 sheet opening under the tab bar
  - empty stars that were almost invisible
  - an enum migration without the snake_case name the other enums use
  - the simulator never getting an APNs token, which led to the stand-in token

### What didn't go well
- **The simulator push demo was slow to get right.** Tapping a notification in the Notification Center list does nothing (SpringBoard only hints a swipe there), and the banner is easy to miss. Only a banner tap right after `xcrun simctl push` works.
- **The `nest --watch` question was skipped again.** The restart rule hides the problem, but a new contributor would still hit it.
- **Dependabot PRs pile up.** ADR-0007 covered the big framework majors, but five other update PRs are still open.
- **The Phase 1 mockup promised more than the stories.** D6 in Stitch shows KPIs that no story asked for, which only came out while building the page.

### Actions for Phase 4
| Action | Why |
|---|---|
| Write the push demo steps in the mobile README: grant permission, `xcrun simctl push`, tap the banner within a few seconds, never tap from the Notification Center list | Next time the demo takes a minute, not an hour |
| Put the real-push setup on the deployment checklist: Firebase project, APNs key, `PUSH_PROVIDER=fcm`, a test on a real iPhone, Android via Firebase Messaging, remove the simulator stand-in token from release builds | It is the only part of US-20 not yet proven |
| Time-box the `nest --watch` investigation (1 hour); document the fix or the workaround in the API README | Third time it comes up |
| Review the open Dependabot PRs once at the start of Phase 4: merge the minor groups, decide on TypeScript 7 and commitlint 21 | Keep the queue empty before the release |
| Compare each remaining screen with its mockup before testing starts, and log the differences as backlog items | Gaps between the mockup and the stories should be decided, not found late |
