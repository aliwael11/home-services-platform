# Sprint 7 — Privacy & Polish

| Field | Value |
|---|---|
| Dates | 2027-02-26 → 2027-03-11 (2 weeks) |
| Milestone | [Sprint 7 — Privacy & Polish](https://github.com/aliwael11/home-services-platform/milestone/7) |
| Board | [AL TAMAYOZ](https://github.com/users/aliwael11/projects/2) |

## Sprint goal
> Start the way from demo to a real product with what costs nothing. A customer can read how their data is used before logging in, and can delete their account from the app. The order flow loses its two rough edges: the button after booking opens the new order, and "My orders" never shows an old status.

This is the first sprint of **Release 1.1**.

## Planning decisions (2026-12-23)

| Decision | Choice | Why |
|---|---|---|
| Scope | **Privacy first**: US-23 and US-24, then US-25 and the bug [#118](https://github.com/aliwael11/home-services-platform/issues/118) | The stores and the Saudi PDPL require privacy pages and account deletion. Neither needs a paid account. |
| Points | **Commit 9 points**; US-07 (5) is a stretch | Velocity was 13 in Sprint 5. 9 leaves room for the stretch story, which would bring it to 14. |
| Paid items | **Still out**: SMS, real push, store accounts, online payment (US-08) | The Product Owner decides later whether to open paid accounts. |
| Deleting with an open order | **Refused** until the order is completed or cancelled | The team needs the name, phone and address to do the job. The message tells the customer what to do. |
| What deletion does | **Anonymize, don't remove the rows** | NFR-PRV-03: orders, prices and stars stay for accounting and reports. |
| Legal text | **Drafted by us, marked as a draft** | It describes what the app really stores. It is not legal advice: a lawyer approves it before a real launch. |
| Map (US-07) | Starts only when the rest is done, with an **ADR first** | It needs a map package and a tile provider. The Product Owner approves any new package. |

## Committed scope

| Story | Title | Points |
|---|---|---|
| [US-23](https://github.com/aliwael11/home-services-platform/issues/123) | Delete my account | 5 |
| [US-24](https://github.com/aliwael11/home-services-platform/issues/96) | Privacy policy and terms | 3 |
| [US-25](https://github.com/aliwael11/home-services-platform/issues/94) | Track my new order after booking | 1 |
| [#118](https://github.com/aliwael11/home-services-platform/issues/118) | Bug: "My orders" keeps an old status | — |
| | **Total committed** | **9** |
| [US-07](https://github.com/aliwael11/home-services-platform/issues/14) | *Stretch:* pick location on map | 5 |

## Task breakdown

### Chores (first)
- [x] Review the Dependabot PRs: [#120](https://github.com/aliwael11/home-services-platform/pull/120) (setup-node 7), [#121](https://github.com/aliwael11/home-services-platform/pull/121) (eslint group), [#122](https://github.com/aliwael11/home-services-platform/pull/122) (prettier, tsx)

### #118 and US-25 · Order flow
- [x] Mobile: when the order screen loads an order, the same order in the "My orders" list is updated
- [x] Mobile: "متابعة الطلب" on the success screen opens the new order; back goes to "My orders"
- [x] Widget tests for both

### US-23 · Delete my account
- [x] Migration: the `users` CHECK lets a customer have no phone **only** when `deleted_at` is set
- [x] API: `DELETE /me`, in one transaction
  - refused with 409 while an order is open
  - clears the name and phone; the district, address details, map location and notes on orders; the free text on cancellations and ratings
  - deletes the OTP codes and device tokens, and revokes every session
- [x] API: a deleted account's access token stops working at once, not after it expires
- [x] OpenAPI, unit and e2e tests, including a new login with the same phone
- [x] Mobile: account screen → explanation → confirm → back to login
- [x] Dashboard: "عميل محذوف" on the orders table and the order page

### US-24 · Privacy policy and terms
- [x] Draft both texts in Arabic and English, checked line by line against the database schema
- [x] Mobile: two pages, linked from the login screen and the account screen
- [x] Product Owner reads and accepts the draft (2026-12-23)

### Closing
- [x] Test plan: new cases for US-23, US-24, US-25 and #118, run locally and on staging (2026-12-23; the cases not run on staging are marked in the plan)
- [x] Update the going-live checklist and the README limitations
- [x] Sprint 7 review and retrospective; close the milestone

## Order of work
1. **Dependabot**, then **#118 and US-25** (small, same screens).
2. **US-23**, the largest and riskiest: API, then mobile and dashboard.
3. **US-24** after it, so the policy describes deletion as it was built.
4. **US-07** only if all of the above is merged.

## Definition of Done
The [story Definition of Done](../01-requirements/user-stories.md#definition-of-done-applies-to-every-story), plus the retro actions from Sprint 6: lockout tests use a second, throwaway admin, never the only one on staging.

## Risks
| Risk | Mitigation |
|---|---|
| Deletion can't be undone | A clear confirmation in the app; one transaction, so it happens fully or not at all; tested on the local database and with a throwaway customer on staging. |
| Personal data stays somewhere we forgot | An e2e test fills every personal field, deletes the account, then checks each table for the old values. |
| A booking is created while the account is being deleted | The user row is locked in the transaction; an e2e test covers both orders of events. |
| The draft policy is taken for a legal one | It is marked as a draft in the repository, and lawyer approval stays open on the going-live checklist. |
| Backups or logs keep old data | Logs hold masked phones only (NFR-PRV-02). Staging has no backups; the retention of production backups goes on the going-live checklist. |

## Not in this sprint
- WhatsApp contact link: needs the company's real number.
- Framework majors held back by [ADR-0007](../adr/0007-dependency-majors-for-release-1.md) (Next 16, NestJS 12, ESLint 10, TypeScript 7): decided at the Sprint 8 planning.
- [#93](https://github.com/aliwael11/home-services-platform/issues/93), [#95](https://github.com/aliwael11/home-services-platform/issues/95), [#97](https://github.com/aliwael11/home-services-platform/issues/97), [#98](https://github.com/aliwael11/home-services-platform/issues/98): stay in the backlog.

## Sprint review

**Goal met.** A customer can read how their data is used before logging in, and can delete the account from the app. The button after booking opens the new order, and "My orders" no longer keeps an old status. All 9 committed points are done. The work finished on 2026-12-23, before the planned window, so the dates above show the plan.

### What was delivered
| Area | Pull requests |
|---|---|
| Plan and dependency updates | [#124](https://github.com/aliwael11/home-services-platform/pull/124), [#120](https://github.com/aliwael11/home-services-platform/pull/120), [#121](https://github.com/aliwael11/home-services-platform/pull/121), [#122](https://github.com/aliwael11/home-services-platform/pull/122) |
| US-25 and [#118](https://github.com/aliwael11/home-services-platform/issues/118): order flow | [#125](https://github.com/aliwael11/home-services-platform/pull/125) |
| US-23: account deletion in the API, the app and the dashboard | [#126](https://github.com/aliwael11/home-services-platform/pull/126), [#127](https://github.com/aliwael11/home-services-platform/pull/127), [#128](https://github.com/aliwael11/home-services-platform/pull/128) |
| US-24: privacy policy and terms, and two privacy fixes found while writing them | [#129](https://github.com/aliwael11/home-services-platform/pull/129), [#130](https://github.com/aliwael11/home-services-platform/pull/130) |
| Test run, and the fixes for [#131](https://github.com/aliwael11/home-services-platform/issues/131) | [#132](https://github.com/aliwael11/home-services-platform/pull/132), [#133](https://github.com/aliwael11/home-services-platform/pull/133), [#134](https://github.com/aliwael11/home-services-platform/pull/134) |

### Test results
Cases and results: [test plan § 12](../05-testing/test-plan.md#12-release-11-sprint-7).

- **One bug, a *Must*, fixed:** with an Arabic keyboard, the login fields ignored ١٢٣, so the customer couldn't log in ([#131](https://github.com/aliwael11/home-services-platform/issues/131)). The dashboard's order search had the same problem.
- **Not run on staging:** logging in again after deletion, deletion from a second session, the English legal pages, and the log check. The plan shows what covers each of them locally.

### Not done / moved
- **US-07 map pin** ([#14](https://github.com/aliwael11/home-services-platform/issues/14)), the stretch story, was not started. It goes back to the backlog.
- **The legal texts are still drafts.** [legal-texts.md](../06-operations/legal-texts.md) lists the open questions for the company and a lawyer.
- **Leftover staging data:** the cancelled order TM-1011 of a deleted test customer.

### Velocity
| Sprint | Committed | Done |
|---|---|---|
| 5 | 13 | 13 |
| 6 | — | — |
| 7 | 9 | 9 |

## Retrospective

### What went well
- **Checking the policy against the code found real problems.** Phone numbers from the admin search reached the API log, and login codes and expired sessions were kept forever. Both were fixed before the policy was accepted ([#129](https://github.com/aliwael11/home-services-platform/pull/129)).
- **Deletion was built for the hard cases first.** Tests cover a booking made during the deletion and check each table for leftover personal data.
- **A person tried the app.** The Product Owner found [#131](https://github.com/aliwael11/home-services-platform/issues/131) by typing the code by hand.

### What didn't go well
- **The Arabic keyboard was never tested.** The app is Arabic-first, but the earlier runs used Latin digits, on staging too. Release 1.0 shipped with this bug.
- **The staging steps were too much at once.** The Product Owner got three tasks in one message and had to ask for them one by one.
- **CI skipped the mobile tests for a legal text change.** The filter didn't include the app's assets; it does since [#134](https://github.com/aliwael11/home-services-platform/pull/134).

### Actions for the next sprint
| Action | Why |
|---|---|
| Type with the on-screen Arabic keyboard in every manual run of a form | [#131](https://github.com/aliwael11/home-services-platform/issues/131) was invisible with pasted text |
| Give the Product Owner one setup step at a time, with the exact screen and button | The staging run stalled on unclear steps |
| When a new kind of file is added to an app, check that the CI filter covers it | [#133](https://github.com/aliwael11/home-services-platform/pull/133) skipped the mobile job |
