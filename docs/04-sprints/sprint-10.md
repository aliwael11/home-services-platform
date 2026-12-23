# Sprint 10 — Map & Welcome

| Field | Value |
|---|---|
| Dates | 2027-04-09 → 2027-04-22 (2 weeks) |
| Milestone | [Sprint 10 — Map & Welcome](https://github.com/aliwael11/home-services-platform/milestone/10) |
| Board | [AL TAMAYOZ](https://github.com/users/aliwael11/projects/2) |

## Sprint goal
> A customer can show the team exactly where the home is, and someone who opens the app for the first time understands what it offers.

## Planning decisions (2026-12-23)

| Decision | Choice | Why |
|---|---|---|
| Map | **Apple MapKit**, no package ([ADR-0009](../adr/0009-map-provider.md)) | Free, no key and no account. Android gets its own map later. |
| "My current location" button | **Yes** | Faster than searching the map. iOS asks for permission only when the button is pressed. |
| Scope | **Map and welcome screens** | Both are in the design (M6, M1) and were never built. |
| Points | **Commit 7** | Sprints 7 to 9 did 9, 8 and 8. The map has native code, so there is some room. |

## Committed scope

| Item | Title | Points |
|---|---|---|
| [#14](https://github.com/aliwael11/home-services-platform/issues/14) | US-07 · Pick location on map | 5 |
| [#93](https://github.com/aliwael11/home-services-platform/issues/93) | US-28 · Welcome screens | 2 |
| **Total** | | **7** |

Details: [user stories](../01-requirements/user-stories.md).

## Tasks

### [#14](https://github.com/aliwael11/home-services-platform/issues/14) · US-07 Map

Already done in earlier sprints: the API stores the pin and checks it, the dashboard opens it in Google Maps, and deleting the account removes it.

- [x] API: each city has a center point, so the map opens on the chosen city
- [x] iPhone: the map, the current location and a small preview picture, in Swift
- [x] App: the map page with a fixed pin in the middle; preview, change and remove on the booking page; the pin goes with the order
- [x] App: ask again when the pin is far from the chosen city
- [x] Privacy policy in both languages, `legal-texts.md`, and the permission text in Arabic and English

### [#93](https://github.com/aliwael11/home-services-platform/issues/93) · US-28 Welcome screens
- [x] Three slides from the M1 design; the Product Owner approves the texts, because the design has only the first one
- [x] Shown once, and never to a logged-in customer

### Closing
- [ ] Test plan: new cases, run locally and on staging
- [ ] New screenshots in the README
- [ ] Sprint 10 review and retrospective; close the milestone

## Order of work
1. The Swift map in a small trial first: gestures inside Flutter, Arabic, and double text size. It is the only unknown.
2. The rest of US-07, with the privacy policy in the **same** pull request that starts collecting the location.
3. The welcome screens.

## Definition of Done
The [story Definition of Done](../01-requirements/user-stories.md#definition-of-done-applies-to-every-story), plus the retro actions from Sprint 9:
- before a staging test, check that the new version is live;
- read the list of changed files before every commit.

## Risks
| Risk | Mitigation |
|---|---|
| The native map behaves badly inside Flutter | The trial comes first. If it fails, stop and go back to the options in ADR-0009 with the Product Owner. |
| The pin is far from the home, because the phone is somewhere else | The app asks again when the pin is far from the chosen city. The typed address stays required. |
| Location is collected before the policy says so | Same pull request, and a lawyer reviews the text before launch, as for the rest of the policy. |

## Not in this sprint
- A map on Android ([#147](https://github.com/aliwael11/home-services-platform/issues/147)) and a map inside the dashboard.
- Searching for a place by name, saved addresses, and following the team live.
- Checking that the pin is inside the coverage area.
