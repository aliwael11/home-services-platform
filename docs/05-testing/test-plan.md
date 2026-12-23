# Test plan: Release 1.0

| Field | Value |
|---|---|
| Sprint | [Sprint 6](../04-sprints/sprint-06.md), task group B ([#87](https://github.com/aliwael11/home-services-platform/issues/87)) |
| Covers | The 19 built stories (all *Must* and *Should* except US-07 and US-08, plus US-22) and the NFRs that 1.0 claims |
| Runs | Twice: **local**, then **staging** ([ADR-0008](../adr/0008-staging-hosting.md)) |

The automated tests (API unit and e2e, dashboard Vitest, mobile widget tests) run in CI on every PR. This plan is the **manual, end-to-end** check across the three apps, done the way a user would: on the iOS simulator and in a browser, against a running API.

## 1. Environments

| | Local | Staging |
|---|---|---|
| API | `npm run dev:api` on `http://localhost:3000` with Docker Postgres | Render free web service, Neon Postgres |
| Dashboard | `npm run dev:dashboard` on `http://localhost:3001` | Vercel |
| Mobile | iOS simulator (iPhone 17 Pro), `flutter run` | iOS simulator, release build with `--dart-define=API_BASE_URL=<Render URL>/api/v1` |
| SMS | Console sender: the code is in the API log | Demo OTP: fixed code for `DEMO_OTP_PHONES` only; other numbers get a random code in the Render log |
| Push | `xcrun simctl push` with `apps/mobile/tool/push-demo.json` (the API's sender is no-op) | Same |
| Data | `npm run db:seed -w apps/api`, then `npm run db:seed:demo -w apps/api` | Both seeds run on each container start |

**Android is not tested in 1.0** (no Android SDK on the development machine, see the Sprint 6 planning decisions). The release notes say so.

**After pulling dependency updates:** stop and start `dev:api` and `dev:dashboard` again before testing; a running dev server keeps the old packages.

**Staging cold start:** the first request after 15 idle minutes waits about a minute, longer than the app's 20 s receive timeout. Before each staging session, call `/api/v1/health` until it returns `200`, then start testing.

## 2. Test data

- **Admin:** the seeded admin (`ADMIN_EMAIL` / `ADMIN_PASSWORD` from the environment, never written in this file or in results).
- **Demo customers:** `0500000001` (سارة) and `0500000002` (خالد), with six orders, one in each status, and one rating.
- **New customer:** any other valid number, for example `0551234567`, to test first login and the profile step.
- All names and numbers are fictional.

## 3. How results are recorded

Each case gets one result per run in [§ 11](#11-results):

| Result | Meaning |
|---|---|
| ✅ Pass | Behaves as expected |
| ❌ Fail → #N | A bug, logged as an issue with the `bug` label. *Must* bugs are fixed in Sprint 6 and the case is run again |
| ⚠️ Known → #N | Differs from the expectation, accepted for 1.0 with a reason in the issue |
| ⏭️ Not run | With the reason (for example: needs a staging account) |

**Exit criteria:** every case has a result on both runs; no open *Must* bug; every ⚠️ has an issue.

## 4. Customer app (mobile)

### Authentication and profile (US-01, US-02, US-03)

| ID | Steps | Expected |
|---|---|---|
| TP-01 | Guest opens the app | Home with the three categories; no login needed to browse |
| TP-02 | Login with `123` and with `0612345678` | Validation error under the field; no code requested (no request in the API log) |
| TP-03 | Login with a new number, enter the code from the log (local) | Logged in; asked for a full name before booking; account created |
| TP-04 | Enter a wrong code 5 times, then the right one | After the 5th: "too many attempts"; the right code is refused for 15 minutes |
| TP-05 | Tap "Resend" right away | Disabled with a countdown from 60 s; works after it |
| TP-06 | Close and reopen the app after login | Still logged in (tokens in the Keychain) |
| TP-07 | Account → edit name, switch language to English and back | Name saved (shown after reopening); the whole app switches language and direction |
| TP-08 | Account → Log out | Back to the login screen (its back arrow opens the guest home); the refresh token no longer works; this phone's device token is removed (no push after logout) |
| TP-09 | Staging: log in as `0500000001` with the demo code | Logged in as سارة; her three demo orders show. Any number not in the list does **not** accept the demo code |

### Catalog (US-04, US-05)

| ID | Steps | Expected |
|---|---|---|
| TP-10 | Open each category | Only visible services, with Arabic names and prices in SAR |
| TP-11 | Search "تنظيف" and "cleaning" | Matching services in both languages; an empty result shows the empty message |
| TP-12 | Open a service, change the option | Description, options and prices; the total updates; an "after inspection" option says so instead of a price |

### Booking (US-06)

| ID | Steps | Expected |
|---|---|---|
| TP-13 | Guest taps "Book" | Asked to log in, then returned to the same booking |
| TP-14 | Open the date chips | Today + 14 days only; days are written with Western digits |
| TP-15 | Choose today | Slots less than 2 hours from now (Riyadh time) are disabled |
| TP-16 | Leave city or district empty, confirm | Inline validation; nothing sent |
| TP-17 | Complete a cash booking with notes | Success screen with the order number; the order is `NEW` with the option's price |
| TP-18 | Turn the network off (simulator: disable the Mac's Wi-Fi, or stop the API) at the confirm step, confirm, turn it back on, confirm again | An error message, then one order only (same `Idempotency-Key`) |

### My orders, tracking, cancel (US-09, US-10, US-11)

| ID | Steps | Expected |
|---|---|---|
| TP-19 | Open "My orders" | Own orders only, newest first, with service, date, time, city and status |
| TP-20 | Open orders in each status | The tracker shows the right step; the team name from `CONFIRMED` on; a cancelled order shows "Cancelled" and the reason |
| TP-21 | Cancel a `NEW` order | Confirmation dialog, then `CANCELLED` |
| TP-22 | Open a `CONFIRMED` order | No cancel button. API: `POST /orders/{id}/cancel` returns `409` |
| TP-23 | API: customer B asks for customer A's order | `404` (no data from another customer) |

### Notifications and rating (US-20, US-21)

| ID | Steps | Expected |
|---|---|---|
| TP-24 | Allow notifications, push `tool/push-demo.json` with the order's id, tap the banner within a few seconds | The app opens that order |
| TP-25 | API log when an admin changes the status | One no-op push logged, in the customer's language, for their devices |
| TP-26 | Rate a `COMPLETED` order: 4 stars + comment | Saved; the rate button is gone; a second rating returns `409` |

## 5. Admin dashboard (web)

| ID | Story | Steps | Expected |
|---|---|---|---|
| TP-30 | US-12 | Log in with the seeded admin | Redirected to Orders |
| TP-31 | US-12 | Wrong password; unknown email | The same generic error for both |
| TP-32 | US-12 | 5 wrong passwords, then the right one | Locked for 15 minutes; the right password is refused while locked |
| TP-33 | US-12 | Call `GET /admin/orders` with a customer token | `403` |
| TP-34 | US-13 | Orders: filter by status, city, category, dates; search by number and phone; next page | Filters stay in the URL; rows match; `NEW` rows highlighted |
| TP-35 | US-16 | Open an order | Customer, address, notes, price, payment, team, the full history |
| TP-36 | US-14 | Assign a team to a `NEW` order | Only teams of the service's category, the order's city first; status becomes `CONFIRMED` |
| TP-37 | US-14 | API: assign a team of another category | `422` |
| TP-38 | US-15 | Move an order through On the way → In progress → Completed | Only allowed next steps are offered; each step in the history (who, when, from → to); a cash order shows **paid** once completed |
| TP-39 | US-15 | Cancel without a reason; with a reason | Refused; then `CANCELLED`, with the reason in the history and in the app |
| TP-40 | US-15 | Complete an "after inspection" order without a final price; set the price; complete | Refused until the price is set |
| TP-41 | US-17 | Create a service (AR + EN) with two options; edit a price; remove an option used by an order | Shown in the app; the old order keeps its option and price |
| TP-42 | US-18 | Hide a service, refresh the app; show it again | Gone from the app at once; back after showing it |
| TP-43 | US-19 | Create a team, deactivate it, try to assign it | Not offered for new orders; old orders keep it; counts on the teams page are right |
| TP-44 | US-21 | Open the rated order and the team | The stars and comment on the order; the team's average |
| TP-45 | US-22 | Overview, change the period | New, in progress, completed and revenue match the orders; breakdown by city and service |
| TP-46 | — | Log out; open `/orders` directly | Redirected to login |

## 6. The whole flow across the three apps

One run, as in the screen recording:

| ID | Steps | Expected |
|---|---|---|
| TP-50 | 1. Customer books on the simulator. 2. Admin finds the new order (highlighted) and assigns a team. 3. Admin moves it to On the way. 4. Push the demo payload, tap it. 5. Admin completes it. 6. Customer rates it. 7. Overview | The app shows each status after a refresh; the rating shows in the dashboard; the overview counts the order and its revenue |

## 7. Language and layout

| ID | Steps | Expected |
|---|---|---|
| TP-60 | Every mobile screen in Arabic | Right-to-left; back arrows and chevrons point the right way; no text cut off on iPhone 17 Pro |
| TP-61 | Every mobile screen in English | Left-to-right; no Arabic left over (NFR-UX-02) |
| TP-62 | Times and dates | Gregorian dates; 12-hour times with ص/م in Arabic and AM/PM in English (NFR-UX-03); Riyadh time |
| TP-63 | Dashboard at 1440 px and at 1024 px | Right-to-left, usable at 1024 px (NFR-CMP-02); tested in Chrome, plus Safari once |
| TP-64 | Larger text (simulator: Settings → Accessibility → Larger Text) on home, booking and order screens | Readable, nothing overlaps |

## 8. Errors and offline

| ID | Steps | Expected |
|---|---|---|
| TP-70 | Stop the API, pull to refresh in the app | A readable error with "Try again"; the app does not crash |
| TP-71 | Start the API again, tap "Try again" | Data loads |
| TP-72 | Wait 15 minutes after login (or shorten the access token in a local run), then open "My orders" | The app refreshes the token without asking to log in again |
| TP-73 | Revoke the session in the database (or reuse an old refresh token), then use the app | Sent back to login; the reused token revokes the whole session family |
| TP-74 | Dashboard: stop the API, open Orders | An error page, not a crash; works again once the API is back |
| TP-75 | API: send an invalid body (for example `phone: 5`) | `400` problem+json with the field errors, no stack trace |

## 9. NFR checks

| ID | NFR | Check | Expected |
|---|---|---|---|
| TP-80 | SEC-01 | Staging URLs over `http://` | Render and Vercel redirect to HTTPS; the dashboard build refuses an `http` `API_URL` |
| TP-81 | SEC-03 | `SELECT password_hash FROM users WHERE role = 'ADMIN'` | Starts with `$argon2id$`; the password is in no log |
| TP-82 | SEC-06 | 21 OTP requests from one IP in 15 minutes (different numbers) | The 21st returns `429` (`AUTH_RATE_LIMIT_PER_IP=20`) |
| TP-83 | SEC-06 | Staging: same with `TRUST_PROXY=3` (see [staging-setup.md](../06-operations/staging-setup.md)) | The limit counts the real client IP, so a second machine is not blocked |
| TP-84 | PRV-02 | Search orders by phone in the dashboard, then search the API log for a full phone number | Only the masked form (`+96655******67`: first 6 and last 2 characters) |
| TP-85 | REL-02 | Send the same `POST /orders` twice with one `Idempotency-Key` | One order: `201`, then `200` with the same order. The same key for a different booking (another service, option, city, date or slot) is refused; changed notes alone return the same order |
| TP-86 | OBS-01 | Send a request with `X-Request-Id: tp-86` | The response and every log line for it carry `tp-86`; logs are JSON on staging |
| TP-87 | OBS-02 | `GET /api/v1/health`; stop the database, try again | `{"status":"ok","database":"up"}`; then `503` with `{"status":"error","database":"down"}` |
| TP-88 | PERF-03 | Dashboard orders page with 50 rows (browser dev tools) | Under 1 s locally; staging noted after the warm-up |
| TP-89 | Demo mode | Start the API with `APP_ENV=production` and console SMS, or with demo OTP settings | Refuses to start (also covered by the e2e tests) |

## 10. Not tested in 1.0

These NFRs are not built yet, so there is nothing to test. Each one goes in the go-live checklist (`docs/06-operations/going-live.md`).

| NFR | Why |
|---|---|
| SEC-10 OWASP review | Done in Sprint 9: [security review](security-review.md) |
| PRV-03 account deletion, PRV-04 privacy policy | Built in Release 1.1: see [§ 12](#12-release-11-sprint-7) |
| PERF-01 p95 under load | Done locally in Sprint 9: [load test](load-test.md). Free hosting sleeps and is not representative |
| PERF-02 Android cold start | Android is not tested |
| PERF-04 HTTP caching | Built in Sprint 9 for the catalog, with e2e tests |
| REL-01 99.5 % availability, REL-03 backups | Free plans: no SLA, no backups (ADR-0008) |
| UX-05 dashboard dark mode | Not built |
| OBS-03 error tracking | Not set up |
| CMP-01 Android 8+ | Android is not tested |

## 11. Results

Filled in during the runs. "Local" first, then "Staging" on the deployed `main`.

| ID | Local (2026-12-04, `3ecb465` + the fixes in this PR) | Staging (2026-12-05, `c14ee8c`, then `1b780b2` after [#116](https://github.com/aliwael11/home-services-platform/pull/116)) |
|---|---|---|
| TP-01 – TP-08 | ✅ Pass | ✅ TP-01, 02, 05, 06, 08; TP-07 language only. ⏭️ TP-03, TP-04: staging has no SMS, only the two demo numbers, and the run kept the demo code out of the tools |
| TP-09 | ⏭️ Not run: staging only | ✅ Pass |
| TP-10 – TP-26 | ✅ Pass | ✅ Pass, except: TP-13 checked up to the login screen; TP-14 first chips only; ⏭️ TP-18 (needs the hosted API off) |
| TP-30 – TP-40 | ✅ Pass | ✅ Pass (TP-31/32 against the API; the right password while locked was not tried). ⏭️ TP-37: covered by the API e2e tests. TP-38: a cash order showed *unpaid* after completion → PO decision, fixed in [#116](https://github.com/aliwael11/home-services-platform/pull/116), run again: pass |
| TP-41 | ⏭️ Not run by hand: covered by the API e2e tests in CI | ⏭️ Same |
| TP-42 – TP-46 | ✅ Pass. The demo orders showed a booking time in the future → [#107](https://github.com/aliwael11/home-services-platform/issues/107), fixed, run again: pass | ✅ Pass. TP-43: create and deactivate checked; "not offered" not checked (no open order to assign) |
| TP-50 | ⏭️ Not run locally: each step passed on its own above; run once on staging with the screen recording | ✅ Pass (TM-1010). Note: "My orders" kept the old status until pulled to refresh |
| TP-60 – TP-62 | ✅ Pass | ✅ Pass |
| TP-63 | ❌ Fail → [#105](https://github.com/aliwael11/home-services-platform/issues/105), fixed, run again: pass | ✅ Pass |
| TP-64 | ❌ Fail → [#109](https://github.com/aliwael11/home-services-platform/issues/109), fixed, run again: pass | ⏭️ Not run (same app build as locally) |
| TP-70 | ❌ Fail → [#108](https://github.com/aliwael11/home-services-platform/issues/108) (a failed pull to refresh said nothing), fixed, run again: pass | ⏭️ Needs the hosted API off |
| TP-71 – TP-73 | ✅ Pass | ✅ TP-72, and a `429` on refresh kept the session with a wait message. ⏭️ TP-71, TP-73: need the hosted API or database changed by hand |
| TP-74 | ❌ Fail → [#106](https://github.com/aliwael11/home-services-platform/issues/106), fixed, run again: pass | ⏭️ Needs the hosted API off |
| TP-75 | ✅ Pass | ✅ Pass |
| TP-80, TP-83 | ⏭️ Not run: staging only | ✅ Pass. TP-83 failed first with `TRUST_PROXY=1` → [#115](https://github.com/aliwael11/home-services-platform/issues/115), set to `3`, run again: pass |
| TP-81, TP-82, TP-84 – TP-87 | ✅ Pass | ✅ TP-82, TP-84 – TP-86, TP-87 first half. ⏭️ TP-81 (database query), TP-87 second half (needs the database off) |
| TP-88 | ⏭️ Not run locally: measured on staging | ✅ Orders page in 0.57 s |
| TP-89 | ⏭️ Not run by hand: covered by the API e2e tests in CI | ⏭️ Same |

All five bugs were *Should* and are fixed in the PR that records this run; no *Must* bug was found.

**Staging run (2026-12-05):** one bug ([#115](https://github.com/aliwael11/home-services-platform/issues/115), a setting, fixed on Render) and one PO decision ([#116](https://github.com/aliwael11/home-services-platform/pull/116)); no *Must* bug. Cases marked ⏭️ need a local machine (stopping the API or the database, reading the database) and passed in the local run.

**Mobile release build (local, 2026-12-04):** `flutter build ios --release --no-codesign` passes (`Runner.app`, 19.8 MB). Running it against the staging API waits for staging.

Each run adds a row per case (or per failed case, with "all others pass"), with the date, the commit tested and any issue links.

## 12. Release 1.1 (Sprint 7)

New cases for [Sprint 7](../04-sprints/sprint-07.md). Deleting needs a **throwaway customer**: on staging that is a third demo number, never one of the two seeded customers.

| ID | Story | Steps | Expected |
|---|---|---|---|
| TP-90 | US-25 | Book, then tap "Track order" on the success screen; go back | The new order's page; back leads to My orders |
| TP-91 | #118 | Open an order whose status changed, go back to My orders | The list shows the new status without a pull to refresh |
| TP-92 | US-23 | Delete the account with an open order | Refused; the screen says why; still logged in |
| TP-93 | US-23 | Close the order, delete again and confirm | Back on login with "Your account was deleted" |
| TP-94 | US-23 | Dashboard: that customer's orders, table and page | "عميل محذوف", no phone, district or call buttons; price, city and status still there |
| TP-95 | US-23 | Log in again with the same number | A new customer: asked for a name, no old orders |
| TP-96 | US-23 | Delete the account from a second session, then use the first phone | The first request there logs it out |
| TP-97 | US-24 | From login with a number typed, open both legal pages and come back | Pages open; the number is still there |
| TP-98 | US-24 | Account → both pages, in Arabic and in English | The right language, the update date and the draft note |
| TP-99 | PRV-02 | TP-84 as changed above | The search text is `[Redacted]` |
| TP-100 | US-01 | Log in, typing the number and the code with an Arabic keyboard (٠-٩) | The digits appear as 0-9 and login works |
| TP-101 | US-13 | Dashboard: search an order by its number in Arabic digits (١٠١١) | The same result as 1011 |

| ID | Local (2026-12-23, `7c64e93`) | Staging (2026-12-23) |
|---|---|---|
| TP-90, TP-91 | ✅ Pass (at [#125](https://github.com/aliwael11/home-services-platform/pull/125)) | ✅ Pass |
| TP-92 – TP-94 | ✅ Pass (at [#127](https://github.com/aliwael11/home-services-platform/pull/127) and [#128](https://github.com/aliwael11/home-services-platform/pull/128)) | ✅ Pass |
| TP-95, TP-96 | ✅ Pass | ⏭️ Not run |
| TP-97 | ✅ Pages open and come back. The typed number: widget test only | ✅ Pass, the typed number is kept |
| TP-98 | ✅ Privacy in Arabic and terms in English. The other two: widget tests only | ✅ Both pages in Arabic, opened from login. ⏭️ English and the account rows not run |
| TP-99 | ✅ Pass, against the API | ⏭️ Not run: needs the Render log |
| TP-100 | ❌ → [#131](https://github.com/aliwael11/home-services-platform/issues/131), found on the staging build. The fix passes its tests | ✅ Pass with the fix ([#132](https://github.com/aliwael11/home-services-platform/pull/132)): the Product Owner logged in with the Arabic keyboard on screen, and pasted Arabic digits turn into 0-9 in the number field |
| TP-101 | ✅ With the fix, by automated tests | ❌ → [#131](https://github.com/aliwael11/home-services-platform/issues/131). ✅ Pass when run again after [#134](https://github.com/aliwael11/home-services-platform/pull/134) |

The staging app was a simulator build from the #132 branch, against the staging API and dashboard. The run left one cancelled order there, TM-1011, whose customer (the third demo number) is deleted.

## 13. Sprint 8 (faster dashboard)

New cases for [Sprint 8](../04-sprints/sprint-08.md).

| ID | Story | Steps | Expected |
|---|---|---|---|
| TP-102 | US-26 | Open Orders, then Reports for this month | Four numbers; the month's revenue is the same on both pages |
| TP-103 | US-26 | Filter the table; press "طلبات جديدة" | The numbers don't change; the card opens the new orders |
| TP-104 | US-26 | Open Orders while the numbers can't load | A short message; the table works |
| TP-105 | US-27 | Filter on new orders, choose a team, wait, then press "إسناد" | Nothing is saved before the button; then the row leaves, the message names the order and team, and the numbers change |
| TP-106 | US-27 | Assign an order from the table after it was assigned in another tab | Refused with the reason; the first team stays; the table can be refreshed |
| TP-107 | US-27 | The customer's app after TP-105 | The order is confirmed, with the team's name |
| TP-108 | #98 | Orders and Services at 1440 px | No sideways scroll; service and city on one line; an icon per category |
| TP-109 | #98 | App home in Arabic, English and with accessibility-size text | No empty area in the cards; nothing cut off |

| ID | Local (2026-12-23) | Staging (2026-12-23, `5f768f9`) |
|---|---|---|
| TP-102, TP-103 | ✅ Pass (at [#138](https://github.com/aliwael11/home-services-platform/pull/138)) | ✅ Pass |
| TP-104 | ✅ Pass, by breaking the address on purpose | ✅ Seen for a few minutes while the new dashboard was live before the new API |
| TP-105, TP-106 | ✅ Pass (at [#139](https://github.com/aliwael11/home-services-platform/pull/139)); the button also works from the keyboard | ✅ Pass |
| TP-107 | ⏭️ Not run | ✅ Pass |
| TP-108 | ✅ Pass (at [#140](https://github.com/aliwael11/home-services-platform/pull/140)) | ✅ Pass; icons checked on the cleaning tab only |
| TP-109 | Covered by the staging column | ✅ Pass. It found large text cut off on the same screen, fixed in #140. English was checked with a temporary build |

The staging app was a simulator build of #140. The run left one cancelled order there, TM-1012.

## 14. Sprint 9 (security and speed)

New cases for [Sprint 9](../04-sprints/sprint-09.md).

| ID | Item | Steps | Expected |
|---|---|---|---|
| TP-110 | #146 | Dashboard on Next.js 16: log in, let the session expire, open every page, assign and cancel an order | Everything works as before |
| TP-111 | #143 | Send many wrong login codes at the same moment | No more than 5 are checked, then the code is locked |
| TP-112 | #143 | Read the response headers of the API and the dashboard | The security headers are there; the server's software is not named |
| TP-113 | BR-09 | In the app: book 5 orders, then a sixth | The sixth is refused, and the message says why |
| TP-114 | BR-09 | Cancel one of the 5 in the dashboard, then press confirm again in the app | The order is accepted |
| TP-115 | PERF-04 | Ask for the services twice, the second time with the `ETag` | `304` and no body; other answers are not stored |
| TP-116 | PERF-04 | Change a price, then ask with the old `ETag` | The new price |
| TP-117 | PERF-01 | [Load test](load-test.md) | p95 under 300 ms for reads and 500 ms for writes |

| ID | Local (2026-12-23) | Staging (2026-12-23, `ba2fb06`) |
|---|---|---|
| TP-110 | ✅ Pass (at [#148](https://github.com/aliwael11/home-services-platform/pull/148)), with a production build for the session | ✅ The pages and cancelling pass. ⏭️ Assigning not repeated |
| TP-111 | ✅ Pass (at [#155](https://github.com/aliwael11/home-services-platform/pull/155)): 9 were checked before the fix, 5 after | ⏭️ Not run: from outside, the answers look the same before and after |
| TP-112 | ✅ Pass | ✅ Pass |
| TP-113, TP-114 | ✅ By automated tests | ✅ Pass |
| TP-115 | ✅ Pass (at [#158](https://github.com/aliwael11/home-services-platform/pull/158)) | ✅ Pass: 10 KB, then 0 |
| TP-116 | ✅ By an automated test | ⏭️ Not run |
| TP-117 | ✅ Pass | ⏭️ Never run on staging |

The staging app was a simulator build of `ba2fb06`. The run left six cancelled orders there, TM-1013 to TM-1018.

## 15. Sprint 10 (map and welcome)

New cases for [Sprint 10](../04-sprints/sprint-10.md). The map itself is Apple's and native, so widget tests use a fake one; these cases check the real one.

| ID | Item | Steps | Expected |
|---|---|---|---|
| TP-118 | US-07 | Choose a city, then "Pick on map" | The map opens on that city |
| TP-119 | US-07 | Move the map with one finger, zoom with two, confirm | The booking page shows the same place, with change and remove |
| TP-120 | US-07 | Confirm without moving the map | Stays on the map and says to move it |
| TP-121 | US-07 | Tap "My current location" for the first time, and refuse | iOS asks only now and says why; a message explains; booking goes on |
| TP-122 | US-07 | Allow it, and tap again | The map moves to the phone's location |
| TP-123 | US-07 | Put the pin far from the chosen city | A warning asks to check it |
| TP-124 | US-07 | Confirm the order, then open it in the dashboard | "Open the customer's location" opens the same place in Google Maps |
| TP-125 | US-07 | Phone in Arabic | Map labels and the permission text are in Arabic |
| TP-126 | US-28 | Open the app for the first time, swipe the three slides, tap "Browse" | The home page opens; the slides don't come back on the next launch |
| TP-127 | US-28 | First launch, tap "Get started" | The login opens |
| TP-128 | US-28 | First launch with accessibility-size text | Everything can be read by scrolling, and both buttons are visible |

| ID | Local (2026-12-23) | Staging (2026-12-23, `a333e8b`) |
|---|---|---|
| TP-118 | ✅ By an automated test with a fake map | ✅ Pass, on Bisha. All 16 cities have a center |
| TP-119, TP-120 | ✅ By automated tests with a fake map | ✅ Pass, before the merge |
| TP-121, TP-122 | ✅ By automated tests with a fake map | ✅ Pass, before the merge |
| TP-123 | ✅ By an automated test | ✅ Pass: the pin in Abha with Bisha chosen |
| TP-124 | ⏭️ Not run | ✅ Pass, before the merge (TM-1019, cancelled after) |
| TP-125 | ⏭️ Not run | ✅ Pass, with the whole simulator in Arabic: the map, its preview and the permission dialog |
| TP-126 | ✅ By automated tests | ✅ Pass, on a new simulator |
| TP-127 | ✅ By an automated test | ⏭️ Not run |
| TP-128 | ✅ By automated tests, in both languages and on a small phone | ✅ Pass, in Arabic |

"Before the merge" means a simulator build of the branch with the staging API.

## 16. Sprint 11 (team card, backups and error tracking)

New cases for [Sprint 11](../04-sprints/sprint-11.md).

| ID | Item | Steps | Expected |
|---|---|---|---|
| TP-129 | US-29 | Dashboard → teams → edit: type a wrong number, then a right one | The wrong one is refused next to the field; the right one shows on the team's card |
| TP-130 | US-29 | Open an active order of that team in the app | A card with the team's name, rating and a call button |
| TP-131 | US-29 | Tap "Call" on the simulator, which can't call | A message shows the team's number |
| TP-132 | US-29 | Tap "Call" on a real iPhone | iOS asks to call that number |
| TP-133 | US-29 | Complete the order, and open it again | The card stays, without the call button |
| TP-134 | US-29 | The order page with accessibility-size text | Nothing is cut; the call button is under the name |
| TP-135 | Backups | Run the backup, then open it with the key | Every table has the same number of rows as the database |
| TP-136 | Backups | Make the restored copy lose rows; change one byte of the file; use another key | Each one fails, and no encrypted file is made in the first case |
| TP-137 | Backups | Use a wrong database address | It fails without printing the address or password |
| TP-138 | Backups | Try to delete a row with the backup user | Refused |
| TP-139 | Backups | Run the workflow on GitHub, download the backup, and restore it on the Product Owner's computer | The staging customers and orders are there |
| TP-140 | Errors | Crash the API with a customer's name and number in the request and the message | One report with the request ID and the route, without the name, number, address, cookies, token or IP |
| TP-141 | Errors | Open a dashboard page while the API answers 500; throw a script error in the browser | One report each, with the API's request ID in the first, and no personal data |
| TP-142 | Errors | Send wrong, refused and unknown requests | Nothing is reported |
| TP-143 | Errors | Leave the DSN empty | Both apps work, and nothing is sent |
| TP-144 | Errors | Cause one error in each app on staging | The Product Owner gets an email for each |
| TP-145 | Errors | Search the services for a text with a NUL character (`a%00b`) | 400, and nothing is reported |

### Results

| ID | Local (2026-12-23) | Staging (2026-12-23, `c6d0244`) |
|---|---|---|
| TP-129 | ✅ Pass | ✅ The right number only; the five demo teams have made-up numbers now |
| TP-130 | ✅ Pass | ✅ Pass (TM-1020) |
| TP-131 | ✅ Pass | ✅ Pass |
| TP-132 | ⏭️ Not run: needs a real iPhone | ⏭️ Not run: needs a real iPhone |
| TP-133 | ✅ By automated tests | ✅ Pass (TM-1020) |
| TP-134 | ✅ Pass, and by automated tests | ⏭️ Not run |
| TP-135 | ✅ Pass, on Postgres 16 and 18 | ✅ Pass: 9 tables match, on GitHub |
| TP-136, TP-137 | ✅ Pass | ⏭️ Not run |
| TP-138 | ✅ Pass | ✅ Pass: the user can read every table and change none |
| TP-139 | – | ✅ Pass: 3 customers and 20 orders, the same as in the dashboard; no codes or sessions |
| TP-140, TP-142 | ✅ By automated tests that read what is sent | – |
| TP-141 | ✅ Pass, with a stand-in for Sentry | ✅ The script error only, with the version (`e1be251`) |
| TP-143 | ✅ Every other test runs this way | – |
| TP-144 | – | ✅ Pass (`18e3728`): both emails arrived. The errors held no name, number or IP address, but Sentry had guessed the city. After a [rule](../06-operations/error-tracking.md) in the account, a new error has none |
| TP-145 | ✅ By automated tests | ✅ 400 on `e1be251`. It was 500 on `18e3728`, found while running TP-144 |
