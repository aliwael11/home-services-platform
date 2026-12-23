# Database Design — AL TAMAYOZ

| Field | Value |
|---|---|
| Engine | PostgreSQL 16 |
| Schema tool | Prisma (migrations in `apps/api/prisma/migrations`) |
| Last updated | 2026-12-03 |
| Related | [Architecture](architecture.md) · [Glossary](../01-requirements/glossary.md) |

## 1. Entity-Relationship Diagram

```mermaid
erDiagram
    users ||--o{ refresh_tokens : "has sessions"
    users ||--o{ orders : "places (customer)"
    users ||--o{ order_status_history : "changes (actor)"
    users ||--o{ device_tokens : "registers"
    cities ||--o{ orders : "located in"
    cities ||--o{ teams : "based in"
    services ||--|{ service_options : "has"
    service_options ||--o{ orders : "booked as"
    teams ||--o{ orders : "assigned to"
    orders ||--|{ order_status_history : "records"
    orders ||--o| ratings : "receives"

    users {
        uuid id PK
        user_role role "CUSTOMER | ADMIN"
        varchar phone UK "E.164, customers"
        varchar email UK "admins"
        varchar password_hash "admins only"
        varchar full_name
        locale preferred_locale "ar | en"
        bool is_active
        int failed_login_attempts
        timestamptz locked_until
        timestamptz created_at
        timestamptz updated_at
        timestamptz deleted_at
    }
    otp_codes {
        uuid id PK
        varchar phone
        varchar code_hash
        int attempts
        timestamptz expires_at
        timestamptz consumed_at
        timestamptz locked_until "after 5 wrong codes"
        timestamptz created_at
    }
    refresh_tokens {
        uuid id PK
        uuid user_id FK
        varchar token_hash UK
        uuid family_id
        timestamptz expires_at
        timestamptz revoked_at
        timestamptz created_at
    }
    device_tokens {
        uuid id PK
        uuid user_id FK
        varchar token UK "512"
        platform platform "IOS | ANDROID"
        timestamptz created_at
        timestamptz updated_at "last registered"
    }
    cities {
        uuid id PK
        varchar name_ar
        varchar name_en
        decimal latitude "center, where the map opens"
        decimal longitude
        bool is_active
        int sort_order
    }
    services {
        uuid id PK
        service_category category
        varchar slug UK
        varchar name_ar
        varchar name_en
        text description_ar
        text description_en
        varchar icon
        bool is_visible
        int sort_order
        timestamptz created_at
        timestamptz updated_at
        timestamptz deleted_at
    }
    service_options {
        uuid id PK
        uuid service_id FK
        varchar label_ar
        varchar label_en
        int price_halalas "NULL = after inspection"
        int sort_order
        timestamptz deleted_at
    }
    teams {
        uuid id PK
        varchar name UK
        service_category category
        uuid city_id FK
        varchar phone "nullable work number, E.164 (US-29)"
        bool is_active
        timestamptz created_at
        timestamptz updated_at
    }
    orders {
        uuid id PK
        bigint order_number UK "shown as TM-1041"
        uuid customer_id FK
        uuid service_option_id FK
        uuid city_id FK
        uuid team_id FK "nullable, set on assignment (US-14)"
        order_status status
        int quoted_price_halalas "copied at booking"
        int final_price_halalas "set by admin if needed"
        payment_method payment_method
        payment_status payment_status
        date scheduled_date
        time time_slot
        varchar district
        text address_details
        decimal latitude
        decimal longitude
        text notes
        text cancellation_reason
        varchar idempotency_key
        int version "optimistic lock"
        timestamptz created_at
        timestamptz updated_at
    }
    order_status_history {
        uuid id PK
        uuid order_id FK
        order_status from_status "NULL on create"
        order_status to_status
        uuid changed_by_id FK
        text reason
        timestamptz created_at
    }
    ratings {
        uuid id PK
        uuid order_id FK "unique"
        smallint stars "1..5"
        text comment
        timestamptz created_at
    }
```

## 2. Enums

| Enum | Values |
|---|---|
| `user_role` | `CUSTOMER`, `ADMIN` |
| `locale` | `ar`, `en` |
| `platform` | `IOS`, `ANDROID` |
| `service_category` | `CLEANING`, `PEST_CONTROL`, `PIGEON_CONTROL` |
| `order_status` | `NEW`, `CONFIRMED`, `ON_THE_WAY`, `IN_PROGRESS`, `COMPLETED`, `CANCELLED` |
| `payment_method` | `CASH`, `ONLINE` |
| `payment_status` | `UNPAID`, `PAID`, `REFUNDED` |

## 3. Constraints & Indexes

| Table | Constraint / Index | Why |
|---|---|---|
| `users` | `UNIQUE(phone)`, `UNIQUE(email)` | One account per phone / email |
| `users` | `CHECK (role <> 'CUSTOMER' OR phone IS NOT NULL OR deleted_at IS NOT NULL)` | Customers must have a phone, until they delete the account |
| `users` | `CHECK (role <> 'ADMIN' OR (email IS NOT NULL AND password_hash IS NOT NULL))` | Admins must have credentials |
| `otp_codes` | `INDEX(phone, created_at DESC)` | Find latest code; rate-limit by phone |
| `refresh_tokens` | `UNIQUE(token_hash)`, `INDEX(family_id)` | Lookup on refresh; revoke whole family on reuse |
| `service_options` | `CHECK (price_halalas IS NULL OR price_halalas >= 0)` | No negative prices |
| `orders` | `UNIQUE(order_number)` from a sequence starting at 1001 | Human-friendly numbers |
| `orders` | `UNIQUE(customer_id, idempotency_key)` | Prevents duplicate orders on retry (NFR-REL-02) |
| `orders` | `INDEX(status, scheduled_date)` | Admin list filtered by status/date |
| `orders` | `INDEX(customer_id, created_at DESC)` | "My orders" |
| `orders` | `INDEX(city_id)`, `INDEX(team_id)` | Filters and team workload |
| `order_status_history` | `INDEX(order_id, created_at)` | Order timeline |
| `ratings` | `UNIQUE(order_id)`, `CHECK (stars BETWEEN 1 AND 5)` | One rating per order |

All foreign keys use `ON DELETE RESTRICT`: nothing that orders depend on can be hard-deleted.

## 4. Design Decisions

| # | Decision | Reasoning |
|---|---|---|
| D1 | **UUID primary keys** (v7, time-ordered) | IDs are not guessable in URLs (no `/orders/1`, `/orders/2` enumeration) and sort well in indexes. A separate `order_number` gives humans a short reference. |
| D2 | **One `users` table with a `role`** instead of separate `customers` / `admins` tables | Lets `order_status_history.changed_by_id` and `refresh_tokens.user_id` point to one table. Role-specific columns are protected by `CHECK` constraints. |
| D3 | **Category is an enum**, not a table | Only 3 fixed categories that drive business rules (team matching, BR-04). Adding one is a code change anyway. Display names are translated in clients. |
| D4 | **Money as integer halalas** | Floating point can't represent money exactly (`0.1 + 0.2 ≠ 0.3`). |
| D5 | **Price snapshot on order** (`quoted_price_halalas`) | Implements BR-03: later price changes don't alter existing orders. |
| D6 | **Soft delete** (`deleted_at`) on services, options, users | Old orders must still show what was booked. Hidden ≠ deleted: `is_visible` hides from customers, `deleted_at` removes from admin lists too. |
| D13 | **Account deletion anonymizes** (US-23, NFR-PRV-03) | The customer's row and orders stay for accounting; the personal fields are cleared in one transaction (`AccountDeletionRepository`). Bookings, ratings and device tokens take a shared lock on the user row, so none can slip in during a deletion. |
| D14 | **Login data is deleted when it is no longer needed** | `otp_codes` rows hold phone numbers, also of people who never finished logging in: each new code request deletes all codes older than 24 hours (the longest OTP rule looks back 1 hour). Each login deletes expired `refresh_tokens`. No scheduler is needed; with no traffic, rows wait for the next request. |
| D7 | **Status history table** (append-only) | Full audit trail (NFR-REL-04) and the source for the customer's progress tracker. |
| D8 | **Optimistic locking** (`orders.version`) | Two admins editing the same order: the second write fails with `409` instead of silently overwriting. |
| D9 | **Hash OTP codes and refresh tokens** | If the database leaks, codes and tokens can't be used directly. Same idea as password hashing. OTP codes use **HMAC-SHA256 with a server secret** (`OTP_PEPPER`): a plain hash of 6 digits could be reversed by trying all 1,000,000 codes. Refresh tokens are 256 random bits, so plain SHA-256 is enough. |
| D12 | **OTP lock stored on the code row** (`otp_codes.locked_until`) | The 15-minute lock after 5 wrong codes (US-01) needs a time; the latest code row for the number already exists, so no extra table is needed. Attempts are counted with one atomic `UPDATE` so parallel guesses can't bypass the limit. |
| D10 | **Address stored on the order** (not only a reference to a saved address) | The order must keep the address used at that time, even if the customer edits or deletes a saved address later. Saved addresses (US-07) come later as a separate table. |
| D11 | **`timestamptz` everywhere; `date` + `time` for the appointment** | Audit times are absolute moments (UTC). The appointment is a local calendar slot in Asia/Riyadh. |

## 5. Seed Data
A seed script (`prisma/seed.ts`) creates: all Asir cities, the full service catalog with sample prices, sample teams, and one admin account from environment variables. No real customer data is ever seeded.
