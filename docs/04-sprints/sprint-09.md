# Sprint 9 — Security & Speed

| Field | Value |
|---|---|
| Dates | 2027-03-26 → 2027-04-08 (2 weeks) |
| Milestone | [Sprint 9 — Security & Speed](https://github.com/aliwael11/home-services-platform/milestone/9) |
| Board | [AL TAMAYOZ](https://github.com/users/aliwael11/projects/2) |

## Sprint goal
> We know how safe and how fast the platform is, in writing and with numbers, and what we found is fixed. The dashboard runs on the current Next.js version.

## Planning decisions (2026-12-23)

| Decision | Choice | Why |
|---|---|---|
| Scope | **Next.js 16, the security review and API speed** | The Product Owner first approved these with Android and the map, about 18 points, then moved Android to later. |
| Points | **Commit 8** | Sprints 7 and 8 did 9 and 8. |
| Next sprint | **Sprint 10:** map ([#14](https://github.com/aliwael11/home-services-platform/issues/14)) | It adds a package, an ADR and a change to the privacy policy. It gets its own plan. |
| Android | **Backlog**, [#147](https://github.com/aliwael11/home-services-platform/issues/147) | Not now. The gaps found while planning are written in the issue. |
| Order | **Next.js first**, then security, then speed | The review then covers the version that stays. |
| Where the load test runs | **On the Mac, never on staging** | Staging is a shared free plan that sleeps; its numbers would mean nothing. |

## Committed scope

| Item | Title | Points |
|---|---|---|
| [#146](https://github.com/aliwael11/home-services-platform/issues/146) | Upgrade the dashboard to Next.js 16 | 3 |
| [#143](https://github.com/aliwael11/home-services-platform/issues/143) | Security review against the OWASP Top 10 | 3 |
| [#144](https://github.com/aliwael11/home-services-platform/issues/144) | API speed: catalog caching and a load test | 2 |
| **Total** | | **8** |

## Tasks

### [#146](https://github.com/aliwael11/home-services-platform/issues/146) · Next.js 16
- [x] Upgrade `next` and `eslint-config-next`; follow the official upgrade guide
- [x] Session guard (`middleware.ts`) and the lint setup moved to the new conventions
- [x] Manual run: login, an expired session, orders, assigning, services, teams, reports
- [x] Remove the `next` ignore rules from Dependabot; update [ADR-0007](../adr/0007-dependency-majors-for-release-1.md)

### [#143](https://github.com/aliwael11/home-services-platform/issues/143) · Security review
- [x] Go through each OWASP Top 10 category for the API, the dashboard and the app, with proof from the code or a test
- [x] Check the dependencies for known vulnerabilities
- [x] Fix what is serious; write down what is accepted and why
- [x] The review in `docs/05-testing/`, linked from the going-live checklist (NFR-SEC-10)

### [#144](https://github.com/aliwael11/home-services-platform/issues/144) · API speed
- [x] Catalog responses carry an `ETag` and cache headers, and an edit in the dashboard still shows in the app (NFR-PERF-04)
- [x] Load test for the main reads and for booking, with p95 recorded against NFR-PERF-01
- [x] Fix a slow query if the numbers show one: none did

### Closing
- [x] Test plan: new cases, run locally and on staging
- [x] Sprint 9 review and retrospective; close the milestone

## Definition of Done
The [story Definition of Done](../01-requirements/user-stories.md#definition-of-done-applies-to-every-story), plus the retro actions from Sprint 8:
- layout tests run at phone width, at normal and double text size;
- a dashboard feature that needs a new endpoint works without it, or waits for the API;
- the simulator's keyboard is shown before the Product Owner is asked to type.

## Risks
| Risk | Mitigation |
|---|---|
| Next.js 16 changes how pages are cached or how sessions are renewed | Its own PR, a full manual run, and a Vercel preview before the merge. |
| The review finds more than 3 points of work | Serious findings are fixed here; the rest become backlog issues. |
| A finding is public before it is fixed | The fix is merged first, then the finding is written in the review. |
| Caching shows an old price | The app always revalidates; a test edits a price and reads it again. |

## Not in this sprint
- Android ([#147](https://github.com/aliwael11/home-services-platform/issues/147)) and the map ([#14](https://github.com/aliwael11/home-services-platform/issues/14)).
- A penetration test by an outside company.
- NestJS 12, ESLint 10 and TypeScript 7: one major per sprint.

## Sprint review

**Goal met.** The security review and the load test are written down, the serious findings are fixed, and the dashboard runs on Next.js 16. All 8 committed points are done. The work finished on 2026-12-23, before the planned window, so the dates above show the plan.

### What was delivered
| Area | Pull requests |
|---|---|
| Plan | [#145](https://github.com/aliwael11/home-services-platform/pull/145) |
| [#146](https://github.com/aliwael11/home-services-platform/issues/146): Next.js 16 | [#148](https://github.com/aliwael11/home-services-platform/pull/148) |
| [#143](https://github.com/aliwael11/home-services-platform/issues/143): fixes for login, redirects and headers | [#155](https://github.com/aliwael11/home-services-platform/pull/155) |
| [#143](https://github.com/aliwael11/home-services-platform/issues/143): at most 5 orders waiting for confirmation (BR-09) | [#156](https://github.com/aliwael11/home-services-platform/pull/156) |
| [#143](https://github.com/aliwael11/home-services-platform/issues/143): the [security review](../05-testing/security-review.md) | [#157](https://github.com/aliwael11/home-services-platform/pull/157) |
| [#144](https://github.com/aliwael11/home-services-platform/issues/144): catalog caching and the [load test](../05-testing/load-test.md) | [#158](https://github.com/aliwael11/home-services-platform/pull/158) |

### Test results
Cases and results: [test plan § 14](../05-testing/test-plan.md#14-sprint-9-security-and-speed). No case failed.

- **Most serious finding:** wrong login codes sent at the same moment got past the limit of 5. Fixed, with a test.
- **Speed:** p95 is 29 ms for reads and 21 ms for writes at 50 requests per second, with 50,000 orders, on one Mac. No query needed a fix.

### Not done / moved
- **The app does not use the catalog cache yet.** It downloads the 10 KB list each time; browsers and proxies can skip it.
- **Two known advisories inside Prisma's command-line tool** (`effect`, `mysql2`) have no fix we can install yet. No request reaches that code; the review explains why they are accepted.
- **Real hosting speed is unknown.** The load test must be repeated there before going live.
- **Leftover staging data:** six cancelled test orders, TM-1013 to TM-1018.

### Velocity
| Sprint | Committed | Done |
|---|---|---|
| 7 | 9 | 9 |
| 8 | 8 | 8 |
| 9 | 8 | 8 |

## Retrospective

### What went well
- **The review tested instead of only reading.** Sending guesses in parallel proved the login-code hole, and proved the fix.
- **The order limit was tried from both sides.** The app was refused, the dashboard cancelled an order, and the same screen in the app then went through.
- **The load test is one command** and makes its own database, so it can be repeated after any big change.

### What didn't go well
- **The first staging check of Next.js 16 ran on the old version**, because the new one was not live yet. It had to be repeated.
- **`next dev` wrote a file that was committed by mistake.** It was removed and is now ignored.
- **The new order limit first broke rating an order.** The e2e tests caught it before the merge.

### Actions for the next sprint
| Action | Why |
|---|---|
| Before a staging test, check that the new version is live (a version number or a new header) | The API goes live many minutes after the merge |
| Read the list of changed files before every commit | Tools write files on their own |
