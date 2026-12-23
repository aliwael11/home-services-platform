# Design review: built screens vs. mockups

| Field | Value |
|---|---|
| Date | 2026-12-04 (Sprint 6, retro action from Sprint 5) |
| Build | `main` after [#91](https://github.com/aliwael11/home-services-platform/pull/91) |
| Mobile | iOS simulator (iPhone 17 Pro), Arabic, logged in as the seeded test customer |
| Dashboard | Chrome at 1440 × 900, Arabic, local admin |
| Mockups | [`docs/03-ui-design/screens/`](../03-ui-design/screens/) (Google Stitch, Phase 1c) |

Each screen was opened next to its mockup. A difference is **fixed** in this review, logged as a **backlog** issue, or **accepted** with a reason. Accepted differences mostly come from the mockups showing features that no user story covers. The mockups were made before the stories were split into sprints.

## Summary

| Result | Count |
|---|---|
| Screens compared | 17 of 18 (M11 not re-run, see below) |
| Fixed in this review | 2 |
| New backlog issues | 6 ([#93](https://github.com/aliwael11/home-services-platform/issues/93)–[#98](https://github.com/aliwael11/home-services-platform/issues/98)) |
| Covered by existing backlog stories | US-07 map pin ([#14](https://github.com/aliwael11/home-services-platform/issues/14)), US-08 online payment ([#15](https://github.com/aliwael11/home-services-platform/issues/15)) |

Layout, colours, the RTL direction, the step indicator, status badges and the bottom navigation match the mockups on every screen.

## Fixed in this review

| Screen | Difference | Fix |
|---|---|---|
| M6 Booking | The date chips wrote the day in Arabic-Indic digits ("٥ ديسمبر"), while prices and times use Western digits, as in the mockup | The day number is now written by the app, only the month name comes from `intl` (unit test added) |
| D2/D3/D4 Dashboard | The pigeon category was called "مكافحة الحمام" in the dashboard, but "طارد الحمام" in the mockups and the mobile app | Dashboard label changed to "طارد الحمام" |

## Mobile

| Screen | Difference | Result |
|---|---|---|
| M1 Onboarding | Built in Sprint 10 ([#93](https://github.com/aliwael11/home-services-platform/issues/93)). The design has only the first slide; the other two are drawn with the app's icons | Matches |
| M2 Login | Terms and privacy policy are plain text, not links | Backlog [#96](https://github.com/aliwael11/home-services-platform/issues/96) |
| M3 OTP | None | Matches |
| M4 Home | No city chip, no promotion banner, no star rating on service cards | Accepted: the city is chosen while booking, promotions are not in the PRD, and ratings belong to teams, not services (US-21) |
| M4 Home | Large empty area inside service cards | Fixed in Sprint 8, [#98](https://github.com/aliwael11/home-services-platform/issues/98) |
| M5 Service details | No rating, no feature chips, no description under each option | Accepted: the catalog API has no such fields; adding them is new catalog content |
| M6 Booking | No map | Backlog US-07 [#14](https://github.com/aliwael11/home-services-platform/issues/14) |
| M6 Booking | City and district are stacked instead of side by side | Accepted: the city list has long names, and the stacked layout fits small phones |
| M7 Payment | Only cash can be chosen; online methods show as "قريباً" | Backlog US-08 [#15](https://github.com/aliwael11/home-services-platform/issues/15) |
| M8 Success | Main button goes home; the mockup's main button opens the new order | Built in Sprint 7 (US-25, [#94](https://github.com/aliwael11/home-services-platform/issues/94)) |
| M9 My orders | Title centred, lighter segmented control | Accepted: follows the app's own Material 3 theme |
| M10 Tracking | No small map of the address | The team card with its call button was built in Sprint 11 ([#95](https://github.com/aliwael11/home-services-platform/issues/95)). The customer picks the place on a map while booking (US-07, [#14](https://github.com/aliwael11/home-services-platform/issues/14)); this page shows the typed address |
| M10 Tracking | Times are Riyadh time (UTC+3), even when the device is in another time zone | Accepted: intended, the service happens in Asir |
| M11 Rating | Not re-run: no completed, unrated order in the local data. Compared when it was built ([#79](https://github.com/aliwael11/home-services-platform/pull/79)); quick tags were left out because the API stores a comment only | Accepted |
| M12 Account | No addresses, payment methods, coupons, WhatsApp, coverage areas or privacy policy | Privacy policy and contact: backlog [#96](https://github.com/aliwael11/home-services-platform/issues/96). The rest: accepted, not in the PRD |

## Dashboard

| Screen | Difference | Result |
|---|---|---|
| D1 Login | No statistics tiles on the green side, no "remember me" or "forgot password" | Accepted: the tiles were placeholder numbers; admins are created by the seed, and password reset is not in the PRD |
| D2 Orders | No KPI cards, no team dropdown in the table | Added in Sprint 8, [#97](https://github.com/aliwael11/home-services-platform/issues/97) and [#136](https://github.com/aliwael11/home-services-platform/issues/136) |
| D2 Orders | The search sits with the filters, not in the top bar | Accepted: one GET form keeps every filter in the URL |
| D2 Orders | Service and city columns wrap onto several lines | Fixed in Sprint 8, [#98](https://github.com/aliwael11/home-services-platform/issues/98) |
| D3 Order details | No map | Backlog US-07 [#14](https://github.com/aliwael11/home-services-platform/issues/14) |
| D4 Services | First letter instead of a category icon | Fixed in Sprint 8, [#98](https://github.com/aliwael11/home-services-platform/issues/98) |
| D4 Services | Option prices shown in full, with the English name under each service | Accepted: the admin needs to see every price |
| D5 Teams | None, apart from fewer demo teams | Matches |
| D6 Reports | No customer rating, average order value, category donut or top services by revenue | Accepted in [#84](https://github.com/aliwael11/home-services-platform/pull/84); could become a story after 1.0 |
| All | No "Settings" item in the menu | Accepted: no story covers settings |
