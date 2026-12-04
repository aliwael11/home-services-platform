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
- [ ] Run the test plan locally, then again on staging. Bugs become issues with the `bug` label; *Must* bugs are fixed in this sprint
- [ ] Mobile release build: `flutter build ios --release --no-codesign` passes, and the app runs on the simulator against the staging API (`--dart-define=API_BASE_URL=…`)

### C · Deployment (staging, demo mode)
- [x] ADR-0008: hosting for staging. Compare current free tiers for the API, PostgreSQL and the dashboard, and choose
- [x] API: an `APP_ENV` setting (`local`, `staging`, `production`). Demo OTP (`DEMO_OTP_PHONES`, `DEMO_OTP_CODE`) and the no-op push sender are allowed **only** when `APP_ENV=staging`; unit and e2e tests prove production still refuses them
- [x] API: production build and start (Dockerfile or the host's build), `prisma migrate deploy` on each release, a demo seed (cities, services, teams, a demo admin, a few orders), trust proxy and CORS for the dashboard's URL
- [ ] Dashboard: deploy with `API_URL` pointing to the staging API; secure cookies over HTTPS (config and guide ready; deploy waits for the accounts)
- [ ] CD: deploy staging automatically when `main` changes and CI is green (as planned in [architecture.md](../02-design/architecture.md))
- [ ] Smoke check after each deploy: `/health`, admin login, one booking from the simulator

### D · Release documentation and demo
- [ ] Go-live checklist (`docs/06-operations/going-live.md`): what a real production needs (SMS provider, Firebase + APNs key and `PUSH_PROVIDER=fcm`, Android push, removing the simulator stand-in token from release builds, backups, error tracking)
- [ ] README: final feature list, real screenshots next to the designs, how to run the whole stack locally, links to the docs, known limitations (Android untested, demo mode)
- [ ] Screen recording: book on the iOS simulator → the admin assigns a team and moves the status in the dashboard → the customer taps the push and sees the order → rates it → the overview shows it
- [ ] Sprint 6 review and retrospective; close the milestone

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
