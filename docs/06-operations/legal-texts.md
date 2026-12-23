# Privacy policy and terms: draft for review

> ⚠️ **Draft.** Written by the development team from what the app really does. It is not legal advice. A lawyer approves it before a real launch ([going-live checklist](going-live.md) §5).

The app reads these files directly, so there is one copy of each text:

| | Arabic | English |
|---|---|---|
| Privacy policy | [privacy_ar.md](../../apps/mobile/assets/legal/privacy_ar.md) | [privacy_en.md](../../apps/mobile/assets/legal/privacy_en.md) |
| Terms of use | [terms_ar.md](../../apps/mobile/assets/legal/terms_ar.md) | [terms_en.md](../../apps/mobile/assets/legal/terms_en.md) |

**To change a text:** edit both languages in the same order, and change `updated:` in both. A test fails when they don't match block by block.

## Where each statement comes from

Every column that holds customer data in `apps/api/prisma/schema.prisma` is listed here. When a new one is added, update the policy, this table and `AccountDeletionRepository`.

| Data | Where | Kept until |
|---|---|---|
| Mobile number, name | `users.phone`, `full_name` | Account deletion |
| Language, joining date | `users.preferred_locale`, `created_at` | Stay on the anonymous row |
| Order: service, city, appointment, prices, payment, status | `orders`, `order_status_history` | Stay, for accounting |
| Order: district, address details, map location, notes, cancellation reason | `orders`, `order_status_history.reason` | Account deletion |
| Rating: stars / comment | `ratings` | Stars stay / comment until account deletion |
| One-time codes (HMAC) and their number | `otp_codes` | 24 hours, then the next code request deletes them; or account deletion |
| Login sessions (SHA-256) | `refresh_tokens` | Ended by logout or account deletion; the row goes at the first login after it expires (30 days) |
| Notification address, iPhone or Android | `device_tokens` | Logout or account deletion |
| IP address, device type, request time | API logs | Decided by the hosting plan: **open** |
| Everything above except codes, sessions, notification addresses and logs | Encrypted daily backups ([how](backups.md)) | 30 days after each backup |

The map location is optional ([US-07](../01-requirements/user-stories.md)). The phone's own location is read only when the customer taps "My current location"; it moves the map and is not sent to our API. Only the confirmed pin is stored, with the order. Apple shows the map ([ADR-0009](../adr/0009-map-provider.md)), and the dashboard links to Google Maps.

Error reports go to Sentry in the EU ([ADR-0011](../adr/0011-error-tracking.md)) without customer data; a test checks it.

The terms follow the business rules BR-01 to BR-08 in the [PRD](../01-requirements/PRD.md#7-business-rules).

## Open questions

| | Question | Who |
|---|---|---|
| 1 | The company's legal name, commercial registration and contact details | Company |
| 2 | How long are order records kept after deletion? Tax law sets a minimum | Lawyer |
| 3 | How long are logs kept? | Company, with the hosting plan |
| 4 | Where is the data hosted? Outside Saudi Arabia, the PDPL has rules for the transfer (staging is in Frankfurt, with sample data) | Lawyer, with the hosting plan |
| 5 | Which SMS company sends the codes? | Company |
| 6 | Work guarantee, complaints, damage and liability: the terms say nothing about them yet | Company and lawyer |
| 7 | A minimum age? | Lawyer |
