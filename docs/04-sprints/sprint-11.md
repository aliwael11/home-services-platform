# Sprint 11 — Team Card & Safety Net

| Field | Value |
|---|---|
| Dates | 2027-04-23 → 2027-05-06 (2 weeks) |
| Milestone | [Sprint 11 — Team Card & Safety Net](https://github.com/aliwael11/home-services-platform/milestone/11) |
| Board | [AL TAMAYOZ](https://github.com/users/aliwael11/projects/2) |

## Sprint goal
> A customer can call the team that is coming, and we can recover the data and hear about errors by ourselves.

## Planning decisions (2026-12-23)

| Decision | Choice | Why |
|---|---|---|
| Who the button calls | **The team's work number** | As in the M10 design. The admin types it in the dashboard. |
| When the number is visible | **From "Confirmed" to "In progress"** | After the job there is no reason to keep it. |
| Backups | **GitHub Actions, encrypted, 30 days** ([ADR-0010](../adr/0010-database-backups.md)) | Free and automatic. Neon's free plan goes back 6 hours only. |
| Error tracking | **Sentry, API and dashboard** ([ADR-0011](../adr/0011-error-tracking.md)) | Free plan with email alerts. The mobile app comes later. |
| Points | **Commit 8** | Sprints 8 to 10 did 8, 8 and 7. |

## Committed scope

| Item | Title | Points |
|---|---|---|
| [#95](https://github.com/aliwael11/home-services-platform/issues/95) | US-29 · Team card with a call button | 3 |
| [#165](https://github.com/aliwael11/home-services-platform/issues/165) | Daily encrypted database backups, with a tested restore | 2 |
| [#166](https://github.com/aliwael11/home-services-platform/issues/166) | Error tracking for the API and the dashboard | 3 |
| **Total** | | **8** |

Details of US-29: [user stories](../01-requirements/user-stories.md).

## Tasks

### [#95](https://github.com/aliwael11/home-services-platform/issues/95) · US-29 Team card
- [x] API: an optional work number for each team; the order returns the team's rating, and its number only while the job is active
- [x] Dashboard: the number in the team form
- [x] App: the team card from the M10 design, and a call button that opens the phone's dialer
- [x] Demo teams get made-up numbers

### [#165](https://github.com/aliwael11/home-services-platform/issues/165) · Backups
- [x] The daily workflow: dump, trial restore, comparison, encryption, upload
- [x] A guide: make the key, restore a backup, and repeat the account deletions made since
- [x] **Product Owner:** make the key and the read-only database user, and add its address to GitHub's secrets
- [x] One full restore from a downloaded, encrypted backup, on the Product Owner's computer
- [x] Privacy policy: deleted data stays in backups for up to 30 days

### [#166](https://github.com/aliwael11/home-services-platform/issues/166) · Error tracking
- [x] **Product Owner:** a Sentry account (free, EU region) with two projects, and their DSNs in Render and Vercel
- [x] API: unexpected errors with the request ID, without personal data
- [x] Dashboard: the same, for its server and its pages
- [x] A test error from each app reaches the Product Owner's email
- [x] Privacy policy: the error tracking service
- [x] Fix what the test found: a NUL character in a search answered 500
- [ ] Sentry no longer stores the guessed city

### Closing
- [ ] Test plan: new cases, run locally and on staging
- [ ] New screenshot of the tracking page in the README; going-live checklist updated
- [ ] Sprint 11 review and retrospective; close the milestone

## Order of work
1. **US-29**: API, then dashboard, then app.
2. **Backups**, before more changes to the database.
3. **Error tracking** last, because it waits for the Sentry account.

## Definition of Done
The [story Definition of Done](../01-requirements/user-stories.md#definition-of-done-applies-to-every-story), plus the retro actions from Sprint 10:
- test Arabic with the whole simulator in Arabic;
- try each new screen with double-size text in a widget test.

## Risks
| Risk | Mitigation |
|---|---|
| Someone downloads a backup from the public repository | It is encrypted before the upload, and only the Product Owner has the key |
| The key is lost | Two copies in two places; the restore trial proves the key works |
| A personal number is given as the team's number | The form says it is a work number that customers will see |
| Personal data reaches Sentry | Only listed fields are sent, phone numbers are masked, and a test checks it |
| Sentry's signup asks for a payment card | Stop there; error tracking moves out of the sprint |
| The simulator can't make calls | The test checks the number handed to the phone. A real call needs a real iPhone |

## Not in this sprint
- Error tracking in the mobile app, and Android ([#147](https://github.com/aliwael11/home-services-platform/issues/147)).
- Calls that hide the numbers of both sides, and chat.
- An uptime monitor: on the free hosting it would keep the API awake all month.
- Online payment ([#15](https://github.com/aliwael11/home-services-platform/issues/15)): a sprint of its own.
