# User Stories — AL TAMAYOZ

Stories follow the format **"As a _role_, I want _goal_, so that _benefit_."**
Acceptance criteria use **Given / When / Then** so each one can become an automated test.

- **Priority:** MoSCoW (Must / Should / Could) — see [PRD §5.3](PRD.md#53-mvp-release-10--moscow)
- **Estimate:** story points (Fibonacci: 1, 2, 3, 5, 8). Relative effort, not hours.
- **Apps:** `API` backend · `MOB` Flutter customer app · `WEB` Next.js admin dashboard

Each story below becomes a GitHub Issue, labelled with its epic and app(s).

## Epics

| ID | Epic | Stories |
|---|---|---|
| E1 | Customer Authentication & Profile | US-01 – US-03, US-23, US-24 |
| E2 | Service Catalog | US-04 – US-05 |
| E3 | Booking | US-06 – US-08 |
| E4 | Order Tracking (customer) | US-09 – US-11, US-25, US-29 |
| E5 | Admin Authentication | US-12 |
| E6 | Order Management (admin) | US-13 – US-16, US-26, US-27 |
| E7 | Catalog Management (admin) | US-17 – US-18 |
| E8 | Team Management (admin) | US-19 |
| E9 | Notifications | US-20 |
| E10 | Ratings | US-21 |
| E11 | Reports | US-22 |

---

## E1 — Customer Authentication & Profile

### US-01 · Log in with phone number (OTP)
**As a** customer, **I want** to log in with my phone number and a one-time code, **so that** I don't need to remember a password.

`Must` · `5 pts` · `API` `MOB`

**Acceptance criteria**
- **Given** I enter a valid Saudi mobile number (`05XXXXXXXX`) **when** I tap "Send code" **then** a 6-digit OTP is sent and I see the code entry screen.
- **Given** I enter an invalid number **when** I tap "Send code" **then** I see a validation error and no OTP is sent.
- **Given** I enter the correct OTP within 5 minutes **when** I submit **then** I am logged in and stay logged in on this device.
- **Given** I enter a wrong OTP 5 times **then** further attempts for that number are blocked for 15 minutes.
- **Given** I request a new code **then** I must wait 60 seconds between requests.
- **Given** this is my first login **then** an account is created automatically.

### US-02 · Complete my profile
**As a** new customer, **I want** to enter my name after first login, **so that** the company knows who I am.

`Must` · `2 pts` · `API` `MOB`

- **Given** I logged in for the first time **then** I am asked for my full name before booking.
- **Given** I am logged in **when** I open "My Account" **then** I can edit my name and preferred language.

### US-03 · Log out
**As a** customer, **I want** to log out, **so that** others using my phone can't access my account.

`Must` · `1 pt` · `API` `MOB`

- **Given** I am logged in **when** I tap "Log out" **then** my session is revoked on the server and I return to the login screen.

---

## E2 — Service Catalog

### US-04 · Browse services by category
**As a** customer, **I want** to browse services grouped by category, **so that** I can find what I need quickly.

`Must` · `3 pts` · `API` `MOB`

- **Given** I open the app **then** I see categories (Cleaning, Pest Control, Pigeon Control) and the visible services under each.
- **Given** a service is hidden by admin **then** it does not appear.
- **Given** I type in the search box **then** services are filtered by name (Arabic or English).
- Catalog can be browsed **without** logging in.

### US-05 · View service details and options
**As a** customer, **I want** to see a service's description, options and prices, **so that** I know what I'm paying before booking.

`Must` · `2 pts` · `API` `MOB`

- **Given** I open a service **then** I see its description, its options, and each option's price or "Priced after inspection".
- **Given** I select an option **then** the estimated total updates.

---

## E3 — Booking

### US-06 · Book a service
**As a** customer, **I want** to book a service option at a date and time, **so that** a team comes to my home.

`Must` · `8 pts` · `API` `MOB`

- **Given** I selected an option **when** I continue **then** I must choose: city, address details, date, time slot and payment method; notes are optional.
- **Given** I choose a date **then** only today + the next 14 days are selectable (BR-01).
- **Given** I choose today **then** slots less than 2 hours from now are disabled (BR-02).
- **Given** all required fields are valid **when** I confirm **then** an order is created with status `NEW`, the price is copied from the option (BR-03), and I see the order number.
- **Given** I am not logged in **when** I tap "Book" **then** I am asked to log in and then returned to the booking.
- **Given** the network fails during confirmation **then** I see an error and no duplicate order is created when I retry (idempotency key).

### US-07 · Pick location on map
**As a** customer, **I want** to drop a pin on a map, **so that** the team finds my home easily.

`Should` · `5 pts` · `MOB` `API`

- **Given** I am on the booking screen **when** I tap "Pick on map" **then** I can place a pin, and its coordinates are saved with the order.
- **Given** location permission is denied **then** I can still book by typing the address.

Added at the Sprint 10 planning:
- The pin is optional; the city and district are still required.
- **Given** I chose a city **when** the map opens **then** it shows that city.
- **Given** I tap "My current location" **then** iOS asks for permission the first time only, and the map moves to me. The app never asks before I tap it.
- **Given** I placed a pin **then** I see it on the booking page, and I can change or remove it before I confirm.
- **Given** the pin is far from the chosen city **then** the app asks me to check it.
- The privacy policy says what is collected and that Apple shows the map.

### US-08 · Pay online
**As a** customer, **I want** to pay with mada, Apple Pay or STC Pay, **so that** I don't need cash.

`Should` · `8 pts` · `API` `MOB`

- **Given** I choose online payment **when** I confirm **then** I am taken to the payment gateway, and the order is created only after successful payment.
- **Given** payment fails **then** I see the reason and can retry or switch to cash.
- Payment status is confirmed **server-side via the gateway webhook**, never trusted from the client.

---

## E4 — Order Tracking (customer)

### US-09 · See my orders
**As a** customer, **I want** to see a list of my orders, **so that** I can follow up on them.

`Must` · `3 pts` · `API` `MOB`

- **Given** I open "My Orders" **then** I see my orders, newest first, with service, date, time, city and status.
- I can only ever see **my own** orders.

### US-10 · Track order status
**As a** customer, **I want** to see the progress of an order, **so that** I know when the team is coming.

`Must` · `2 pts` · `API` `MOB`

- **Given** I open an order **then** I see a progress tracker: New → Confirmed → On the way → In progress → Completed, and the assigned team name once confirmed.
- **Given** an order is cancelled **then** the tracker shows "Cancelled" and the reason if provided.

### US-11 · Cancel my order
**As a** customer, **I want** to cancel an order that hasn't been confirmed, **so that** I'm not charged for something I no longer need.

`Must` · `2 pts` · `API` `MOB`

- **Given** my order is `NEW` **when** I tap "Cancel" and confirm **then** its status becomes `CANCELLED`.
- **Given** my order is in any other status **then** the cancel button is not shown, and the API rejects the request with `409 Conflict` (BR-05).

---

## E5 — Admin Authentication

### US-12 · Admin login
**As an** admin, **I want** to log in with email and password, **so that** only staff can access the dashboard.

`Must` · `3 pts` · `API` `WEB`

- **Given** valid credentials **then** I am logged in and redirected to the orders page.
- **Given** invalid credentials **then** I see a generic error ("Invalid email or password"), never which field was wrong.
- **Given** 5 failed attempts **then** the account is temporarily locked for 15 minutes.
- Customer tokens **cannot** access admin endpoints (`403 Forbidden`).

---

## E6 — Order Management (admin)

### US-13 · View and filter orders
**As an** admin, **I want** to see all orders with filters, **so that** I can focus on what needs action.

`Must` · `5 pts` · `API` `WEB`

- **Given** I open Orders **then** I see a paginated table: number, customer, phone, service/option, city, date/time, price, payment method, team, status.
- I can filter by status, city, category and date range, and search by order number or phone.
- New orders are visually highlighted.

### US-14 · Assign a team
**As an** admin, **I want** to assign an order to a team, **so that** the work gets done.

`Must` · `3 pts` · `API` `WEB`

- **Given** an order is `NEW` **when** I assign a team **then** the status becomes `CONFIRMED`.
- The team dropdown shows only teams matching the service category (BR-04), with teams in the order's city listed first.
- **Given** I try to assign a team of a different category via the API **then** I get `422 Unprocessable Entity`.

### US-15 · Update order status
**As an** admin, **I want** to move an order through its lifecycle, **so that** the customer sees accurate progress.

`Must` · `3 pts` · `API` `WEB`

- Only transitions allowed by the state machine ([PRD §6.3](PRD.md#63-order-lifecycle-state-machine)) are offered and accepted; others return `409 Conflict`.
- Cancelling requires a reason.
- Every status change is recorded in an **order history** (who, when, from → to).
- **Given** an order has price "after inspection" **then** it cannot be marked `COMPLETED` until a final price is set (BR-07).

### US-16 · View order details
**As an** admin, **I want** to see full details and history of an order, **so that** I can answer customer calls.

`Must` · `2 pts` · `API` `WEB`

- Shows customer info, address and map pin, notes, price, payment, team and the full status history.

---

## E7 — Catalog Management (admin)

### US-17 · Manage services and options
**As an** admin, **I want** to create and edit services and their options, **so that** the catalog stays up to date.

`Must` · `5 pts` · `API` `WEB`

- I can create/edit a service: category, name (AR + EN), description (AR + EN), icon/image, display order.
- I can add/edit/remove options with a price, or mark them "priced after inspection".
- Removing an option used by existing orders **soft-deletes** it (orders keep their data).

### US-18 · Show or hide a service
**As an** admin, **I want** to hide a service temporarily, **so that** customers can't book it when it's unavailable.

`Must` · `1 pt` · `API` `WEB`

- Toggling visibility takes effect immediately in the customer app (BR-06).

---

## E8 — Team Management (admin)

### US-19 · Manage teams
**As an** admin, **I want** to create and edit teams, **so that** I can assign orders correctly.

`Must` · `3 pts` · `API` `WEB`

- A team has: name, category, home city, active flag.
- Deactivated teams cannot receive new assignments but keep their history.
- The teams page shows each team's active and completed order counts.

---

## E9 — Notifications

### US-20 · Get notified on status change
**As a** customer, **I want** a push notification when my order status changes, **so that** I don't have to keep checking the app.

`Should` · `5 pts` · `API` `MOB`

- **Given** an admin changes my order status **then** I receive a push notification in my preferred language within 1 minute.
- Tapping the notification opens that order.

---

## E10 — Ratings

### US-21 · Rate a completed order
**As a** customer, **I want** to rate my experience, **so that** the company can improve.

`Should` · `3 pts` · `API` `MOB` `WEB`

- **Given** an order is `COMPLETED` **then** I can rate it once (1–5 stars + optional comment).
- Admins see the rating on the order and the team's average rating.

---

## E11 — Reports

### US-22 · Dashboard overview
**As a** manager, **I want** key numbers at a glance, **so that** I understand how the business is doing.

`Could` · `5 pts` · `API` `WEB`

- Shows: new orders, orders in progress, completed orders and revenue for a selected period.
- Breakdown of orders by city and by service.

---

## Release 1.1

Added after Release 1.0. US-07 and US-08 above are also still open.

### US-23 · Delete my account (E1)
**As a** customer, **I want** to delete my account from the app, **so that** the company no longer keeps my personal data.

`Should` · `5 pts` · `API` `MOB` `WEB`

- **Given** I am on the account screen **when** I tap "Delete my account" **then** the app explains what is deleted and what is kept, and asks me to confirm.
- **Given** I confirm **then** my name and phone, the address details, map location and notes of my orders, and my rating comments are removed; I am logged out on every device.
- **Given** I have an open order (`NEW` to `IN_PROGRESS`) **then** deletion is refused with a clear message, and nothing changes.
- **Given** my account was deleted **then** the orders, prices and stars stay for accounting, and the dashboard shows "عميل محذوف" instead of a name.
- **Given** I log in later with the same phone **then** I get a new, empty account.

### US-24 · Privacy policy and terms (E1)
**As a** customer, **I want** to read the privacy policy and the terms before I log in, **so that** I know what happens to my data.

`Should` · `3 pts` · `MOB`

- **Given** I am on the login screen **when** I tap "Privacy Policy" or "Terms of Use" **then** the page opens, and I can come back without losing the phone number I typed.
- **Given** I am logged in **then** both pages are on the account screen.
- The pages are in Arabic and English, work offline, and show the date they were last updated.
- The privacy policy lists the data the app really stores, why, how long, and how to delete the account (US-23).

The text is a **draft**: a lawyer must approve it before a real launch (going-live checklist).

Not in this story: the WhatsApp contact link (needs the company's number) and the coverage areas from M12.

### US-25 · Track my new order after booking (E4)
**As a** customer, **I want** to open my new order right after booking, **so that** I can follow it without searching the list.

`Could` · `1 pt` · `MOB`

- **Given** my booking succeeded **when** I tap "متابعة الطلب" **then** the tracking screen of that order opens.
- **Given** I go back from there **then** I land on "My orders", not on the finished booking form.

### US-26 · Key numbers on the orders page (E6)
**As an** admin, **I want** the key numbers above the orders table, **so that** I see what needs attention without opening the reports.

`Could` · `3 pts` · `API` `WEB`

- **Given** I open the orders page **then** I see four numbers: new orders and orders in progress (any date), orders completed today, and this month's revenue.
- "Today" and "this month" use the **service date** in Riyadh time, like the reports page, so both pages show the same numbers for the same dates.
- **Given** I filter the table **then** the four numbers don't change.
- **Given** the numbers fail to load **then** the table still works.

### US-27 · Assign a team from the orders table (E6)
**As an** admin, **I want** to assign a team to a new order from the table, **so that** I confirm several orders without opening each one.

`Could` · `3 pts` · `WEB`

- **Given** a `NEW` order in the table **then** its row has a team list, with the same teams and order as the order page (active, right category, same city first).
- **Given** I choose a team **then** nothing is saved until I press "إسناد", because the customer is notified.
- **Given** the assignment succeeds **then** a message names the order and the team, even if the order leaves the filtered table.
- **Given** someone changed the order first **then** I see why it failed, and nothing is overwritten.
- Orders that already have a team show its name; changing it stays on the order page.

### US-28 · Welcome screens (E1)
**As a** new visitor, **I want** a short introduction when I first open the app, **so that** I know what it offers before I browse.

`Could` · `2 pts` · `MOB`

- **Given** I open the app for the first time **then** I see three short slides, as in the M1 design.
- **Given** any slide **when** I tap "ابدأ الآن" **then** the login opens; **when** I tap "تصفح الخدمات بدون تسجيل" **then** the home page opens.
- **Given** I left the slides once, or I am logged in **then** I don't see them again.
- They work in Arabic and English, without internet, and with large text.

### US-29 · Team card with a call button (E4)
**As a** customer, **I want** to see the team that is coming and call it, **so that** I can explain the way or tell them something.

`Could` · `3 pts` · `API` `WEB` `MOB`

- **Given** a team is assigned to my order **then** I see a card with its name, and its average rating once it has one.
- **Given** the order is Confirmed, On the way or In progress, and the team has a number **when** I tap "اتصال" **then** the phone's dialer opens with that number.
- **Given** the order is completed or cancelled, or the team has no number **then** there is no call button, and the API does not return the number.
- **Given** I am an admin **then** I can add, change or remove a team's work number. It must be a Saudi mobile number.

---

## Summary (Release 1.0)

| Priority | Stories | Points |
|---|---|---|
| Must | 17 | 53 |
| Should | 4 | 21 |
| Could | 1 | 5 |
| **Total** | **22** | **79** |

## Definition of Done (applies to every story)
- [ ] Code merged to `main` through a reviewed Pull Request
- [ ] All acceptance criteria covered by automated tests (unit and/or integration)
- [ ] CI pipeline green (lint, type-check, tests, build)
- [ ] API changes reflected in the OpenAPI spec
- [ ] UI works in Arabic (RTL) and English
- [ ] No new secrets committed; config via environment variables
- [ ] Documentation updated where relevant
