# Sprint 6 — Release 1.0 (Phase 4)

| Field | Value |
|---|---|
| Dates | 2027-02-12 → 2027-02-25 (2 weeks) |
| Milestone | [Sprint 6 — Release 1.0](https://github.com/aliwael11/home-services-platform/milestone/6) |
| Board | [AL TAMAYOZ — Release 1.0](https://github.com/users/aliwael11/projects/2) |

## Sprint goal
> Ship Release 1.0 as a portfolio project. The whole system is tested end to end against a written test plan, runs on a free hosted staging environment in demo mode, and is presented on GitHub with real screenshots and a screen recording. Nothing new is built for customers or admins.

## Planning decisions (2026-12-04)

| Decision | Choice | Why |
|---|---|---|
| Scope | **No new stories.** US-07 map pin ([#14](https://github.com/aliwael11/home-services-platform/issues/14)) and US-08 online payment ([#15](https://github.com/aliwael11/home-services-platform/issues/15)) stay in the backlog for after 1.0 | Every *Must* works end to end. A map SDK or a payment gateway would add setup and risk right before the release. |
| Points | **No story points this sprint**: the work is testing, deployment and documentation, tracked as tasks with their own issues | Velocity stays a measure of story work (11 → 13 → 14 → 15 → 13). |
| Hosting | **Free cloud hosting** for one `staging` environment: the API and PostgreSQL on a free tier, the dashboard on a free static/edge host. The provider is chosen in **ADR-0008**, after checking the current free-tier limits (sleep, expiry, database size) | A real deployment shows the full path from commit to running system, at no cost. Free tiers change often, so the comparison is done when the ADR is written, not now. |
| Paid services | **Demo mode, no paid accounts.** On staging, a short list of test phone numbers gets a fixed demo OTP, and pushes use the no-op sender (logged). Real SMS and real push stay ready behind their ports and are documented in a go-live checklist | An SMS provider and an Apple Developer account cost money and add nothing to the code. The push tap is already shown on the simulator. |
| `production` environment | **Not deployed in 1.0.** Only `staging` exists. The API keeps refusing console SMS and no-op push when it runs as production | Demo mode must never be possible on a real environment; that rule stays enforced in code. |
| Demo for GitHub / CV | **A screen recording and real screenshots in the README.** No public live link and no release tag for now | Chosen by the Product Owner. The staging URL is used for testing and the recording, and isn't advertised. |
| Android | **iOS is the tested platform.** There is no Android SDK on the development machine; installing it (a large download) needs the Product Owner's OK. Until then, Android is listed as untested in the release notes | The app is cross-platform Flutter, but only what was actually run is claimed. |

## Task breakdown

### A · Sprint 5 retro actions
- [x] Review the open Dependabot PRs once ([#73](https://github.com/aliwael11/home-services-platform/pull/73)–[#77](https://github.com/aliwael11/home-services-platform/pull/77)): merge the minor groups if CI is green, and decide on TypeScript 7 and commitlint 21 (merge, or close and ignore until after 1.0)
- [x] Time-boxed (1 hour): why `nest --watch` misses new files; write the fix or the workaround in the API README
- [x] Mobile README: the push demo steps (grant permission, `xcrun simctl push`, tap the banner within a few seconds, never from the Notification Center list)
- [x] Remove this phone's device token on logout, so a signed-out phone gets no more order pushes
- [x] Compare each built screen (M1–M12, D1–D6) with its mockup; log every difference as a backlog issue or as "accepted" ([design-review.md](../05-testing/design-review.md))

### B · Testing
- [x] Test plan ([`docs/05-testing/test-plan.md`](../05-testing/test-plan.md)): end-to-end scenarios across the three apps, Arabic and English on mobile, RTL, error and offline cases, and the NFR checks (rate limits, auth expiry, health check)
- [x] Run the test plan locally ([#110](https://github.com/aliwael11/home-services-platform/pull/110)), then again on staging ([#117](https://github.com/aliwael11/home-services-platform/pull/117)). Bugs become issues with the `bug` label; *Must* bugs are fixed in this sprint
- [x] Mobile release build: `flutter build ios --release --no-codesign` passes, and the app runs on the simulator against the staging API (`--dart-define=API_BASE_URL=…`)

### C · Deployment (staging, demo mode)
- [x] ADR-0008: hosting for staging. Compare current free tiers for the API, PostgreSQL and the dashboard, and choose
- [x] API: an `APP_ENV` setting (`local`, `staging`, `production`). Demo OTP (`DEMO_OTP_PHONES`, `DEMO_OTP_CODE`) and the no-op push sender are allowed **only** when `APP_ENV=staging`; unit and e2e tests prove production still refuses them
- [x] API: production build and start (Dockerfile or the host's build), `prisma migrate deploy` on each release, a demo seed (cities, services, teams, a demo admin, a few orders), trust proxy and CORS for the dashboard's URL
- [x] Dashboard: deploy with `API_URL` pointing to the staging API; secure cookies over HTTPS
- [x] CD: deploy staging automatically when `main` changes and CI is green (as planned in [architecture.md](../02-design/architecture.md))
- [x] Smoke check after each deploy: `/health`, admin login, one booking from the simulator

### D · Release documentation and demo
- [x] Go-live checklist (`docs/06-operations/going-live.md`): what a real production needs (SMS provider, Firebase + APNs key and `PUSH_PROVIDER=fcm`, Android push, removing the simulator stand-in token from release builds, backups, error tracking)
- [x] README: final feature list, real screenshots next to the designs, how to run the whole stack locally, links to the docs, known limitations (Android untested, demo mode)
- [x] Screen recording: book on the iOS simulator → the admin assigns a team and moves the status in the dashboard → the customer taps the push and sees the order → rates it → the overview shows it
- [x] Sprint 6 review and retrospective; close the milestone

## Order of work
1. **A first** (small, and they clear the queue): Dependabot, logout cleanup, README notes.
2. **ADR-0008 and `APP_ENV`** next, because every other deployment task depends on them.
3. **Deploy staging**, then **run the test plan** locally and on staging, and fix the bugs found.
4. **Docs and the recording last**, on the tested staging build, so the screenshots show the final app.

## Definition of Done
- Code and docs merged to `main` through a PR with green CI, as before.
- Every test-plan scenario has a result (pass, fixed, or logged as a known issue with a reason).
- Staging is deployed from `main` and passes its smoke check.
- The README shows real screenshots and links the recording.
- Claims in the README and the release notes match what was actually run (for example: iOS tested, Android not).

## Risks
| Risk | Mitigation |
|---|---|
| Demo mode leaks into a real environment | It is switched on only by `APP_ENV=staging` and an explicit phone list; production keeps refusing console SMS and no-op push, with tests for both. |
| The free tier sleeps, expires or limits the database | ADR-0008 records the limits and what happens when they hit; the demo seed can recreate the data in one command. The README doesn't depend on a live link. |
| Staging behaves differently from local (proxy headers, cookies, CORS, time zone) | The test plan runs twice, locally and on staging; the smoke check covers login, a booking, and the dashboard session. |
| Secrets end up in the repository | Hosting secrets live in the host's settings and GitHub Actions secrets only; `.env` files stay ignored, and the go-live checklist lists every variable. |
| The recording or screenshots show test data that looks real | The demo seed uses clearly fictional names and numbers. |
| Dependabot majors break the build late in the sprint | They are handled first, one group at a time, or deferred with ADR-0007. |

## Sprint review

**Goal met.** Release 1.0 is tested end to end, both locally and on staging. It runs on free hosting in demo mode, and the README shows real screenshots and the screen recording. No new customer or admin feature was built, as planned. The work finished on 2026-12-05, before the planned window, so the dates above show the plan.

### What was delivered
| Area | Pull requests |
|---|---|
| Plan; Sprint 5 retro actions (TypeScript 7 deferred, token removed on logout, design review) | [#90](https://github.com/aliwael11/home-services-platform/pull/90), [#92](https://github.com/aliwael11/home-services-platform/pull/92), [#91](https://github.com/aliwael11/home-services-platform/pull/91), [#99](https://github.com/aliwael11/home-services-platform/pull/99) |
| Staging: ADR-0008, `APP_ENV` and demo OTP, Docker image and demo seed, Vercel config | [#100](https://github.com/aliwael11/home-services-platform/pull/100), [#101](https://github.com/aliwael11/home-services-platform/pull/101), [#102](https://github.com/aliwael11/home-services-platform/pull/102), [#103](https://github.com/aliwael11/home-services-platform/pull/103) |
| Test plan, local run with five fixes ([#105](https://github.com/aliwael11/home-services-platform/issues/105)–[#109](https://github.com/aliwael11/home-services-platform/issues/109)) | [#104](https://github.com/aliwael11/home-services-platform/pull/104), [#110](https://github.com/aliwael11/home-services-platform/pull/110) |
| Go-live checklist and release build, README, demo video | [#111](https://github.com/aliwael11/home-services-platform/pull/111), [#112](https://github.com/aliwael11/home-services-platform/pull/112), [#113](https://github.com/aliwael11/home-services-platform/pull/113) |
| Staging run: cash orders paid on completion, "غداً" in the dashboard (PO decisions); results and setup notes | [#116](https://github.com/aliwael11/home-services-platform/pull/116), [#117](https://github.com/aliwael11/home-services-platform/pull/117) |

### Staging
- Live since 2026-12-05. The API and the database are in Frankfurt: Render and Neon. The dashboard is on Vercel. The URLs are in [staging-setup.md](../06-operations/staging-setup.md) and aren't advertised.
- **CD works.** Render deploys a `main` commit only after its checks pass, and Vercel builds on each push. This was checked with [#116](https://github.com/aliwael11/home-services-platform/pull/116).
- The demo seed adds two fictional customers and six orders, so the dashboard and the app have data from the first start.

### Test results
- **Local run:** five bugs, all *Should*, all fixed and run again ([#110](https://github.com/aliwael11/home-services-platform/pull/110)).
- **Staging run:**
  - One bug, [#115](https://github.com/aliwael11/home-services-platform/issues/115): with `TRUST_PROXY=1`, the per-IP limit counted proxy addresses. It was a setting, now `3`, and TP-83 passed when run again.
  - Two results were PO decisions, both fixed in [#116](https://github.com/aliwael11/home-services-platform/pull/116):
    - a completed cash order now counts as paid;
    - the dashboard says "غداً" for tomorrow.
  - Cases that need a local machine (stopping the API or the database, reading the database) are marked ⏭️; they passed locally. The admin login cases were skipped by the PO after TP-31 locked the admin account.
- **No *Must* bug is open.**
- One new low-priority observation: "My orders" keeps an old status until pulled to refresh ([#118](https://github.com/aliwael11/home-services-platform/issues/118)).

### Not done / moved
- **Android** is untested: there is no Android SDK on the development machine. The README and the go-live checklist say so.
- **Real SMS and push** need paid accounts. They are on the [go-live checklist](../06-operations/going-live.md), not in 1.0.
- **Backlog after 1.0:**
  - US-07 map pin ([#14](https://github.com/aliwael11/home-services-platform/issues/14)) and US-08 online payment ([#15](https://github.com/aliwael11/home-services-platform/issues/15));
  - the design-review stories ([#93](https://github.com/aliwael11/home-services-platform/issues/93)–[#97](https://github.com/aliwael11/home-services-platform/issues/97));
  - visual polish ([#98](https://github.com/aliwael11/home-services-platform/issues/98));
  - [#118](https://github.com/aliwael11/home-services-platform/issues/118).
- **Leftover staging data** from testing: an inactive test team ("فريق اختبار TP-43") and the completed order TM-1010. They are harmless; recreating the Neon database clears them.

### Velocity
No story points this sprint (planning decision): the work was tasks, not stories. Release 1.0 in story points:

| Sprint | Committed | Done |
|---|---|---|
| 1 | 11 | 11 |
| 2 | 13 | 13 |
| 3 | 14 | 14 |
| 4 | 15 | 15 |
| 5 | 13 | 13 |
| 6 | — | — |

## Retrospective

### What went well
- **Running the plan twice paid off.**
  - The local run found five layout and error-handling bugs.
  - The staging run found what only a real host shows: the proxy chain behind `TRUST_PROXY`.
- **Demo mode stayed safe.** The demo OTP and the no-op push work only with `APP_ENV=staging`, and tests prove production still refuses them.
- **The seeds made staging useful at once.** It had data on the first deploy, and restarts are safe.
- **PO decisions were made, not guessed.** "Unpaid after completion" could have been called a bug or left alone. The PO decided, and the fix ([#116](https://github.com/aliwael11/home-services-platform/pull/116)) was verified on staging the same day.

### What didn't go well
- **Free-tier assumptions were wrong twice.**
  - Render asked for a card even on its Free plan. [#114](https://github.com/aliwael11/home-services-platform/pull/114) (moving the API to Vercel) was written, then closed when the PO chose to add a card.
  - A service created from the public repository URL can't wait for CI. It needs the Render GitHub app.
  - Both are now in [staging-setup.md](../06-operations/staging-setup.md).
- **`TRUST_PROXY` was guessed.** The setup said `1` (one proxy), but Render has three hops in front of the API. The value should have come from the request headers first.
- **The lockout test locked the only admin.** TP-31 used the real admin account on a shared environment. The cases after it had to be skipped or done with the API.

### Actions for after 1.0
| Action | Why |
|---|---|
| Before trusting a proxy setting, log `X-Forwarded-For` on the host once and count the hops | [#115](https://github.com/aliwael11/home-services-platform/issues/115) came from a guess |
| Run lockout tests with a second, throwaway admin (or locally only) | One test shouldn't block the rest of the run |
| Read a host's sign-up and deploy docs end to end (card, GitHub app) before writing the ADR | ADR-0008 missed both |
| Start the backlog with the PO: [#96](https://github.com/aliwael11/home-services-platform/issues/96) (privacy policy, needed for a real launch) and [#118](https://github.com/aliwael11/home-services-platform/issues/118) | The next release starts from a ranked backlog |
