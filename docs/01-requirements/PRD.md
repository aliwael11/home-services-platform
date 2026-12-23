# Product Requirements Document (PRD) — AL TAMAYOZ

| Field | Value |
|---|---|
| Product | AL TAMAYOZ — Home Services Platform |
| Version | 0.1 (Draft) |
| Status | In review |
| Last updated | 2026-12-03 |
| Related | [User Stories](user-stories.md) · [Non-Functional Requirements](non-functional-requirements.md) · [Glossary](glossary.md) |

---

## 1. Overview

AL TAMAYOZ is a home-services company operating across all cities of the **Asir region, Saudi Arabia**. It offers cleaning, pest control and pigeon-repellent installation.

Today, customers book by phone call or WhatsApp. Orders are tracked manually, which leads to lost requests, double-booked teams and no visibility into business performance.

This product digitizes the full lifecycle of a service order: **discover → book → assign → execute → complete → rate**.

## 2. Problem Statement

| Who | Problem |
|---|---|
| Customers | No easy way to see available services and prices, pick a time slot, or know the status of their request. |
| Operations staff | Orders arrive through scattered channels (calls, WhatsApp). Assigning teams and tracking progress is manual and error-prone. |
| Management | No data on demand by city, service popularity, revenue or team utilization. |

## 3. Goals & Success Metrics

| Goal | Metric | Target (3 months after launch) |
|---|---|---|
| Move bookings to the app | % of orders created via app | ≥ 60% |
| Faster handling | Median time from *New* → *Confirmed* | < 30 minutes |
| Reliable operations | Orders lost or double-booked | 0 |
| Customer satisfaction | Average rating | ≥ 4.5 / 5 |

### Non-goals (for this release)
- A marketplace for third-party service providers (all teams are company employees).
- Services outside the Asir region.
- Subscriptions / recurring contracts.

## 4. Users & Personas

### 4.1 Customer — "Abdullah, 34, Abha"
Lives in a villa with his family. Wants his water tank cleaned every few months and occasional pest control. Prefers Arabic, uses an iPhone, pays with mada or cash. Cares about **trust, punctuality and clear pricing**.

### 4.2 Operations Admin — "Huda, dispatcher"
Works at the company office. Receives orders, confirms them with customers, assigns them to the right team in the right city, and updates status. Works on a desktop browser all day. Cares about **speed and a clear overview**.

### 4.3 Business Owner / Manager
Checks the dashboard to see orders, revenue, and which cities and services are growing. Manages prices and the service catalog.

### 4.4 Technician / Team Lead *(Phase 2)*
Receives assigned jobs on a mobile app and updates job status from the field. In the MVP, admins update status on their behalf.

## 5. Scope

### 5.1 Service Catalog (initial)

| Category | Services |
|---|---|
| **Cleaning** | Homes & villas · Apartments · Majlis & sofas · Carpets · Water tanks (cleaning & sterilization) · Post-renovation cleaning |
| **Pest Control** | All insect types: cockroaches, ants & termites, bed bugs, rodents, mosquitoes & flies, general preventive spraying |
| **Pigeon Control** | Pigeon-repellent installation: nets, spikes, wires (priced after on-site inspection) |

Each service has **options** (e.g. apartment size, tank type, insect type). Each option has either a **fixed price** or is **priced after inspection**.

### 5.2 Coverage
All cities and governorates of Asir, including Abha, Khamis Mushait, Bisha, Al-Namas, Muhayil, Ahad Rufaidah, Sarat Abidah, Dhahran Al-Janub, Rijal Alma, Tathlith, Al-Majardah, Balqarn, Tanomah, Tarib, Al-Birk, Bariq. The list of cities is managed as data, not hard-coded.

### 5.3 MVP (Release 1.0) — MoSCoW

| Priority | Feature |
|---|---|
| **Must** | Phone number + OTP login for customers |
| **Must** | Browse service catalog by category, with options and prices |
| **Must** | Create a booking: service option, city, address/location, date, time slot, notes |
| **Must** | Payment method selection: **cash on service** (online payment is Should) |
| **Must** | Customer order list and order status tracking |
| **Must** | Customer can cancel an order while it is still *New* |
| **Must** | Admin web dashboard: login with email + password |
| **Must** | Admin: list, filter and view orders; assign a team; change status |
| **Must** | Admin: manage services, options, prices and visibility |
| **Must** | Admin: manage teams (name, city, category) |
| **Must** | Arabic (RTL) as primary language, English supported |
| **Should** | Push notifications to customer on status change |
| **Should** | Online payment (mada, Apple Pay, STC Pay) via a Saudi payment gateway |
| **Should** | Customer rates a completed order (1–5 stars + comment) |
| **Should** | Saved addresses with map pin |
| **Could** | Dashboard KPIs and simple reports (orders by city/service, revenue) |
| **Could** | Promo codes |
| **Won't (this release)** | Technician mobile app · in-app chat · subscriptions · ZATCA e-invoicing integration |

## 6. Key User Flows

### 6.1 Booking flow (customer)
1. Open app → (login with OTP if needed)
2. Pick a category → pick a service → pick an option (see price)
3. Choose city, address, date and time slot; add notes/photos
4. Choose payment method → review → confirm
5. See confirmation screen with order number → order appears in "My Orders" with status *New*

### 6.2 Dispatch flow (admin)
1. New order appears in dashboard (highlighted)
2. Admin reviews it, optionally calls the customer
3. Admin assigns a team that serves that category and city → status becomes *Confirmed*
4. Admin updates status as work progresses: *On the way* → *In progress* → *Completed*

### 6.3 Order lifecycle (state machine)

```mermaid
stateDiagram-v2
    [*] --> NEW: customer books
    NEW --> CONFIRMED: admin assigns team
    NEW --> CANCELLED: customer or admin cancels
    CONFIRMED --> ON_THE_WAY
    CONFIRMED --> CANCELLED: admin cancels
    ON_THE_WAY --> IN_PROGRESS
    IN_PROGRESS --> COMPLETED
    COMPLETED --> [*]
    CANCELLED --> [*]
```

Only the transitions above are allowed. The backend enforces them; clients cannot skip states.

## 7. Business Rules

| ID | Rule |
|---|---|
| BR-01 | A booking date must be today or within the next 14 days. |
| BR-02 | A booking for today must be at least 2 hours after the current time. |
| BR-03 | The price of an order is **copied** from the service option at booking time. Later price changes do not affect existing orders. |
| BR-04 | An order can only be assigned to a team whose category matches the service's category. |
| BR-05 | A customer can cancel only while the order is *New*. Admins can cancel *New* or *Confirmed* orders, with a reason. |
| BR-06 | Services marked hidden are not shown to customers but remain on existing orders. |
| BR-07 | Options priced "after inspection" create an order with price = null; the admin sets the final price before completion. |
| BR-08 | All prices are in SAR and **include 15% VAT** (decided, see §9 Q1). |
| BR-09 | A customer can have at most **5** orders waiting for confirmation (*New*). Another one is refused until one is confirmed or cancelled (Sprint 9). |

## 8. Release Plan (high level)

| Phase | Content |
|---|---|
| Phase 1 — Requirements & Design | PRD, user stories, architecture, ERD, API contract, ADRs |
| Phase 2 — Setup | Monorepo, CI, Docker, project board |
| Phase 3 — Sprints | Backend API → Mobile app → Admin dashboard |
| Phase 4 — Release 1.0 | Testing, deployment, documentation, demo |
| Later | Technician app, online payments, reports |

## 9. Open Questions

| # | Question | Owner | Status |
|---|---|---|---|
| Q1 | Do displayed prices include VAT (15%)? | Business | **Decided 2026-12-03:** yes, displayed prices include VAT |
| Q2 | Is there a transport fee for distant cities (e.g. Tathlith, Al-Birk)? | Business | Open |
| Q3 | Which SMS provider for OTP (e.g. Unifonic, Twilio)? A mock provider is used in development. | Engineering | Open |
| Q4 | Which payment gateway for online payment (e.g. Moyasar, Tap, HyperPay)? | Engineering | Open |
| Q5 | Working hours and available time slots per day? | Business | **Decided 2026-12-03:** 8 AM – 8 PM, 2-hour slots, every day (configurable) |
| Q6 | Maximum orders per team per day (capacity)? | Business | Open |

## 10. Assumptions & Constraints
- All teams are company employees; one team handles one order at a time.
- Customers are in Saudi Arabia with Saudi mobile numbers (`+9665XXXXXXXX`).
- Personal data is handled under the Saudi **Personal Data Protection Law (PDPL)**.
- This is a portfolio project: business data (prices, teams, customers) is sample data.
