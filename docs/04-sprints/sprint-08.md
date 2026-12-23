# Sprint 8 — Faster Dashboard

| Field | Value |
|---|---|
| Dates | 2027-03-12 → 2027-03-25 (2 weeks) |
| Milestone | [Sprint 8 — Faster Dashboard](https://github.com/aliwael11/home-services-platform/milestone/8) |
| Board | [AL TAMAYOZ](https://github.com/users/aliwael11/projects/2) |

## Sprint goal
> An admin opens the orders page and sees at once what needs attention, then confirms new orders without leaving the table. The visual differences left from the design review are gone.

## Planning decisions (2026-12-23)

| Decision | Choice | Why |
|---|---|---|
| Scope | US-26 and US-27 (split from [#97](https://github.com/aliwael11/home-services-platform/issues/97)), then the polish in [#98](https://github.com/aliwael11/home-services-platform/issues/98) | The Product Owner chose the dashboard over the map. |
| Points | **Commit 8**; Next.js 16 (3) is a stretch | Sprint 7 did 9. |
| Where the numbers come from | **A small new endpoint**, `GET /admin/orders/summary` | `/admin/stats` needs a period, so it can't count every open order. One light query also keeps the page fast. |
| Dates in the numbers | **Service date**, Riyadh time | Same rule as the reports page, so the two never disagree. |
| Assigning from the table | **A team list and a button**, `NEW` orders only | The mockup has a list on every row. Assigning notifies the customer, so one wrong click must not do it. |
| Icons | **Drawn in the code** (inline SVG) | No new package. |
| Framework majors ([ADR-0007](../adr/0007-dependency-majors-for-release-1.md)) | **Next.js 16 only, as a stretch** | One major per sprint. The dashboard gets a full manual run in this sprint anyway. NestJS 12, ESLint 10 and TypeScript 7 stay for later. |

## Committed scope

| Story | Title | Points |
|---|---|---|
| [US-26](https://github.com/aliwael11/home-services-platform/issues/97) | Key numbers on the orders page | 3 |
| [US-27](https://github.com/aliwael11/home-services-platform/issues/136) | Assign a team from the orders table | 3 |
| [#98](https://github.com/aliwael11/home-services-platform/issues/98) | Small visual polish from the design review | 2 |
| | **Total committed** | **8** |
| — | *Stretch:* upgrade the dashboard to Next.js 16 | 3 |

## Task breakdown

### US-26 · Key numbers
- [x] OpenAPI, then API: `GET /admin/orders/summary` (admins only), with unit and e2e tests, including the change of day and month in Riyadh time
- [x] Dashboard: four cards above the filters; the table still works when they fail to load
- [x] Test: the numbers match the reports page for the same dates

### US-27 · Assign from the table
- [x] Dashboard: team list and "إسناد" button on `NEW` rows, reusing the order page's team rules and server action
- [x] Success and error messages above the table, including an order changed by someone else
- [x] Usable with the keyboard, and each list is labelled with its order number

### #98 · Visual polish
- [x] Dashboard orders table: service and city stay readable at 1440 px
- [x] Dashboard services: a category icon instead of the first letter
- [x] Mobile home: no large empty area in the service cards, checked in both languages and with large text

### Stretch · Next.js 16
- [ ] Upgrade on its own PR, after everything above is merged; the ADR is updated

### Closing
- [x] Test plan: new cases, run locally and on staging (2026-12-23)
- [x] New dashboard screenshots in the README
- [x] Sprint 8 review and retrospective; close the milestone

## Order of work
1. **US-26**: API first, then the cards.
2. **US-27**, on the same page.
3. **#98** last, because the table changes in US-27.
4. **Next.js 16** only if all of the above is merged.

## Definition of Done
The [story Definition of Done](../01-requirements/user-stories.md#definition-of-done-applies-to-every-story), plus the retro actions from Sprint 7:
- manual runs type into forms with the on-screen Arabic keyboard;
- the Product Owner gets one setup step at a time;
- a new kind of file is checked against the CI filter.

## Risks
| Risk | Mitigation |
|---|---|
| A wrong click confirms an order and notifies the customer | A separate button; the team can still be changed on the order page. |
| Two admins assign the same order | The existing version check refuses the second one; tested from the table too. |
| The team list makes the crowded table wider | The payment column moves under the amount, and the table is checked at 1440 px and on a tablet width. |
| The numbers slow the page down | One aggregate query, loaded next to the table, not before it. |

## Not in this sprint
- US-07 map ([#14](https://github.com/aliwael11/home-services-platform/issues/14)), US-08 online payment ([#15](https://github.com/aliwael11/home-services-platform/issues/15)), onboarding ([#93](https://github.com/aliwael11/home-services-platform/issues/93)), the team card ([#95](https://github.com/aliwael11/home-services-platform/issues/95)).
- The "Settings" item and the search in the top bar from the D2 mockup: the [design review](../05-testing/design-review.md) accepted both differences.

## Sprint review

**Goal met.** The orders page opens with four key numbers, a new order can be confirmed from its row, and the differences listed in [#98](https://github.com/aliwael11/home-services-platform/issues/98) are fixed. All 8 committed points are done. The work finished on 2026-12-23, before the planned window, so the dates above show the plan.

### What was delivered
| Area | Pull requests |
|---|---|
| Plan | [#137](https://github.com/aliwael11/home-services-platform/pull/137) |
| US-26: summary endpoint and the four numbers | [#138](https://github.com/aliwael11/home-services-platform/pull/138) |
| US-27: assign from the table | [#139](https://github.com/aliwael11/home-services-platform/pull/139) |
| [#98](https://github.com/aliwael11/home-services-platform/issues/98): table columns, category icons, home cards | [#140](https://github.com/aliwael11/home-services-platform/pull/140) |
| Test run | [#141](https://github.com/aliwael11/home-services-platform/pull/141) |

### Test results
Cases and results: [test plan § 13](../05-testing/test-plan.md#13-sprint-8-faster-dashboard). All eight cases pass on staging.

- **Found and fixed while checking [#98](https://github.com/aliwael11/home-services-platform/issues/98):** with accessibility-size text, the logo row on the app's home ran past the edge, and category chips, names and prices were cut off.
- **Not covered by automated tests:** the number cards and the assign form in the dashboard. The API behind them and the message text are tested.

### Not done / moved
- **Next.js 16**, the stretch, was not started. The Product Owner closed the sprint without it; it is a candidate for Sprint 9.
- **On a tablet** (1024 px) the orders table still scrolls sideways to reach the team column.
- **Leftover staging data:** the cancelled test order TM-1012.

### Velocity
| Sprint | Committed | Done |
|---|---|---|
| 6 | — | — |
| 7 | 9 | 9 |
| 8 | 8 | 8 |

## Retrospective

### What went well
- **The numbers were tested against the reports page.** An e2e test compares the two for the same dates, including the change of day and month in Riyadh.
- **The failure message proved itself.** On staging the new dashboard went live a few minutes before the new API. The table kept working and only the numbers were missing.
- **One setup step for the Product Owner.** Logging in was the only thing asked for in the staging run.

### What didn't go well
- **The large-text problem was older than this sprint.** The widget tests run in a window wider than a phone, which hid the overflow, and it went out with Release 1.0.
- **The dashboard and the API don't go live together.** Harmless this time, because the page expected it.
- **The simulator's keyboard was hidden again**, and the Product Owner had to ask for it.

### Actions for the next sprint
| Action | Why |
|---|---|
| Run layout tests at phone width, at normal and double text size | The default test window hides overflows |
| A dashboard feature that needs a new endpoint must work without it, or wait until the API is live | They are deployed separately |
| Show the simulator's keyboard before asking the Product Owner to type | It blocked the login twice |
