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
- [ ] Test plan: new cases, run locally and on staging
- [ ] Sprint 9 review and retrospective; close the milestone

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
