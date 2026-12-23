# Sprint 9 — Android

| Field | Value |
|---|---|
| Dates | 2027-03-26 → 2027-04-08 (2 weeks) |
| Milestone | [Sprint 9 — Android](https://github.com/aliwael11/home-services-platform/milestone/9) |
| Board | [AL TAMAYOZ](https://github.com/users/aliwael11/projects/2) |

## Sprint goal
> A customer can book and follow an order on an Android phone just as on an iPhone. The dashboard runs on the current Next.js version.

## Planning decisions (2026-12-23)

| Decision | Choice | Why |
|---|---|---|
| Scope | **Next.js 16 and Android** | The Product Owner approved Android, security and speed, and the map: about 18 points together. They are split over three sprints. |
| Points | **Commit 8** | Sprints 7 and 8 did 9 and 8. |
| Next sprints | **Sprint 10:** security review ([#143](https://github.com/aliwael11/home-services-platform/issues/143)) and API speed ([#144](https://github.com/aliwael11/home-services-platform/issues/144)). **Sprint 11:** map ([#14](https://github.com/aliwael11/home-services-platform/issues/14)) | The map adds a package, an ADR and a change to the privacy policy, so it comes last. Each sprint still gets its own plan. |
| Order | **Next.js first** | It was left over from Sprint 8, and its manual run is easier before other changes. |
| Android tools | **Command-line tools, a Java runtime and one emulator**, without Android Studio | Enough to build and test. The Mac has 112 GB free; the size is confirmed with the Product Owner before the download. |
| Oldest Android | **8.0 (API 26)** | Set by NFR-CMP-01. Flutter's default is API 24. |
| Android push | **Not included** | It needs a Firebase project. The app already runs without push. |

## Committed scope

| Item | Title | Points |
|---|---|---|
| [#](https://github.com/aliwael11/home-services-platform/issues/) | Upgrade the dashboard to Next.js 16 | 3 |
| [#](https://github.com/aliwael11/home-services-platform/issues/) | Run and test the customer app on Android | 5 |
| **Total** | | **8** |

## Tasks

### [#](https://github.com/aliwael11/home-services-platform/issues/) · Next.js 16
- [ ] Upgrade `next` and `eslint-config-next`; follow the official upgrade guide
- [ ] Session guard (`middleware.ts`) and the lint setup moved to the new conventions
- [ ] Manual run: login, an expired session, orders, assigning, services, teams, reports
- [ ] Remove the `next` ignore rules from Dependabot; update [ADR-0007](../adr/0007-dependency-majors-for-release-1.md)

### [#](https://github.com/aliwael11/home-services-platform/issues/) · Android
- [ ] Install the Android tools and an emulator (Product Owner approves the download and the licences)
- [ ] Internet permission in the release build; API 26 as the oldest version
- [ ] App name and launcher icon, checked on iOS too
- [ ] A local build can reach the API on the Mac, without allowing plain HTTP in release builds
- [ ] CI builds an APK, and the filter covers `apps/mobile/android/**`
- [ ] Customer cases of the test plan on the emulator: Arabic and English, back button, on-screen Arabic keyboard, large text, offline
- [ ] A start on Android 8, if an emulator image for it runs on this Mac

### Closing
- [ ] Test plan: Android results, and the dashboard run on staging
- [ ] README: Android status and screenshots
- [ ] Sprint 9 review and retrospective; close the milestone

## Definition of Done
The [story Definition of Done](../01-requirements/user-stories.md#definition-of-done-applies-to-every-story), plus the retro actions from Sprint 8:
- layout tests run at phone width, at normal and double text size;
- a dashboard feature that needs a new endpoint works without it, or waits for the API;
- the emulator's or simulator's keyboard is shown before the Product Owner is asked to type.

## Risks
| Risk | Mitigation |
|---|---|
| Next.js 16 changes how pages are cached or how sessions are renewed | Its own PR, a full manual run, and a Vercel preview before the merge. |
| An emulator is not a real phone | Speed (NFR-PERF-02) stays open on the going-live checklist until a real phone is tested. |
| The Android build makes CI slow | It runs only when the app changes, with a Gradle cache. |
| Android shows more bugs than 5 points allow | *Must* bugs are fixed here; the rest go to the backlog. |

## Not in this sprint
- Google Play (paid account), release signing, Android push.
- NestJS 12, ESLint 10 and TypeScript 7: one major per sprint.
