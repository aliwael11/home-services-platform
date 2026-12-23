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
- [ ] New dashboard screenshots in the README
- [ ] Sprint 8 review and retrospective; close the milestone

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
