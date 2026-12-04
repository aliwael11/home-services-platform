# System Architecture — AL TAMAYOZ

| Field | Value |
|---|---|
| Version | 0.1 (Draft) |
| Last updated | 2026-12-03 |
| Related | [Database Design](database.md) · [API Design](api-design.md) · [OpenAPI spec](api/openapi.yaml) · [ADR-0003](../adr/0003-modular-monolith.md) · [ADR-0004](../adr/0004-authentication.md) |

Diagrams follow the [C4 model](https://c4model.com): we zoom in level by level — **Context → Containers → Components**.

---

## 1. System Context (C4 Level 1)

Who uses the system, and which external systems it depends on.

```mermaid
flowchart TB
    customer(["👤 Customer<br/><small>Books and tracks services</small>"])
    admin(["👤 Admin / Dispatcher<br/><small>Manages orders, catalog, teams</small>"])

    system["🏢 AL TAMAYOZ Platform<br/><small>Booking & operations for home services</small>"]

    sms["📨 SMS Provider<br/><small>Sends OTP codes</small>"]
    fcm["🔔 Firebase Cloud Messaging<br/><small>Push notifications</small>"]
    pay["💳 Payment Gateway<br/><small>mada · Apple Pay · STC Pay (Phase 2)</small>"]
    maps["🗺️ Maps SDK<br/><small>Location picker</small>"]

    customer -->|uses mobile app| system
    admin -->|uses web dashboard| system
    system -->|sends OTP| sms
    system -->|sends push| fcm
    system -.->|charges & webhooks| pay
    customer -.->|map tiles| maps
```

## 2. Containers (C4 Level 2)

The deployable/runnable units and how they communicate.

```mermaid
flowchart LR
    subgraph clients["Clients"]
        mobile["📱 Customer App<br/><b>Flutter</b><br/><small>iOS · Android</small>"]
        dash["🖥️ Admin Dashboard<br/><b>Next.js</b><br/><small>Browser</small>"]
    end

    subgraph backend["Backend"]
        api["⚙️ REST API<br/><b>NestJS</b><br/><small>/api/v1 · OpenAPI</small>"]
        db[("🗄️ Database<br/><b>PostgreSQL</b>")]
    end

    ext["External services<br/><small>SMS · FCM · Payment</small>"]

    mobile -->|HTTPS / JSON<br/>JWT| api
    dash -->|HTTPS / JSON<br/>JWT| api
    api -->|Prisma| db
    api -->|HTTPS| ext
```

| Container | Responsibility | Notes |
|---|---|---|
| **Customer App** (Flutter) | UI for customers: catalog, booking, tracking. | Holds **no business rules** beyond input validation for UX. Talks only to the API. |
| **Admin Dashboard** (Next.js) | UI for staff: orders, catalog, teams, reports. | Uses the same public API as the mobile app, under `/admin/*` routes with `ADMIN` role. |
| **REST API** (NestJS) | All business rules, authentication, authorization, persistence, integrations. | Single deployable — a **modular monolith** ([ADR-0003](../adr/0003-modular-monolith.md)). Stateless, so it can scale horizontally. |
| **Database** (PostgreSQL) | Source of truth for all data. | Schema managed with Prisma migrations. See [database.md](database.md). |

**Why both clients use one API:** one place for business rules and security. The dashboard is *not* allowed to talk to the database directly.

## 3. API Components (C4 Level 3)

The API is split into **feature modules**. Each module owns its data and exposes a service interface to other modules.

```mermaid
flowchart TB
    subgraph api["NestJS API"]
        direction TB
        auth["auth<br/><small>OTP, admin login, JWT, guards</small>"]
        users["users<br/><small>profile, roles</small>"]
        catalog["catalog<br/><small>cities, services, options</small>"]
        orders["orders<br/><small>booking, lifecycle, history, ratings</small>"]
        teams["teams<br/><small>teams, assignment rules</small>"]
        notif["notifications<br/><small>push via FCM</small>"]
        reports["reports<br/><small>dashboard stats</small>"]
        common["common / infra<br/><small>Prisma, config, logging, errors</small>"]
    end

    auth --> users
    orders --> catalog
    orders --> teams
    orders -. "OrderStatusChanged event" .-> notif
    reports --> orders
```

### 3.1 Layers inside a module

```
orders/
├── orders.controller.ts         # HTTP: routes, DTO validation, auth guards
├── admin-orders.controller.ts   # HTTP: /admin/orders routes
├── dto/                         # Request/response shapes (class-validator)
├── orders.service.ts            # Application layer: use cases (createOrder, cancelOrder, assignTeam…)
├── domain/
│   └── order-state-machine.ts   # Pure business rules, no framework, no DB → easy unit tests
├── orders.repository.ts         # Data access via Prisma
└── orders.module.ts
```

| Layer | Knows about | Must NOT |
|---|---|---|
| Controller | HTTP, DTOs, guards | contain business rules or call Prisma |
| Service (application) | use cases, domain, repositories | know about HTTP (req/res objects) |
| Domain | business rules only | import NestJS or Prisma |
| Repository | Prisma, SQL | contain business rules |

Dependencies point **inward**: Controller → Service → Domain. This keeps the most important code (rules like the order state machine) easy to test and independent of frameworks.

### 3.2 External integrations: Ports & Adapters

Every external service sits behind an interface, so we can swap providers and use fakes in development and tests:

| Port (interface) | Dev / test adapter | Production adapter |
|---|---|---|
| `SmsSender` | `ConsoleSmsSender` (logs the OTP) | Unifonic / Twilio (TBD, PRD Q3) |
| `PushSender` | `NoopPushSender` | `FcmPushSender` |
| `PaymentGateway` *(Phase 2)* | `FakePaymentGateway` | Moyasar / Tap (TBD, PRD Q4) |

## 4. Key Flows

### 4.1 Customer login (OTP)

```mermaid
sequenceDiagram
    autonumber
    actor C as Customer App
    participant API
    participant DB as PostgreSQL
    participant SMS as SMS Provider

    C->>API: POST /auth/otp/request {phone}
    API->>API: rate-limit check (per phone + IP)
    API->>DB: store hash(code), expiresAt = now+5m
    API->>SMS: send "Your code is 123456"
    API-->>C: 204 No Content
    C->>API: POST /auth/otp/verify {phone, code}
    API->>DB: find valid OTP, compare hash, attempts++
    API->>DB: upsert user (role=CUSTOMER)
    API->>DB: store hash(refreshToken)
    API-->>C: 200 {accessToken (15m), refreshToken (30d), user, isNewUser}
```

### 4.2 Booking an order

```mermaid
sequenceDiagram
    autonumber
    actor C as Customer App
    participant API as OrdersService
    participant DB as PostgreSQL

    C->>API: POST /orders + Idempotency-Key
    API->>DB: order with same (customer, key) exists?
    alt already exists
        API-->>C: 200 existing order (no duplicate)
    else new
        API->>DB: load option (visible, not deleted), city (active)
        API->>API: validate date/slot (BR-01, BR-02)
        API->>DB: BEGIN
        API->>DB: INSERT order (price copied from option — BR-03, status NEW)
        API->>DB: INSERT status_history (null → NEW)
        API->>DB: COMMIT
        API-->>C: 201 order
    end
```

### 4.3 Admin assigns a team

```mermaid
sequenceDiagram
    autonumber
    actor A as Admin Dashboard
    participant API as OrdersService
    participant SM as OrderStateMachine
    participant DB as PostgreSQL
    participant N as NotificationsService

    A->>API: POST /admin/orders/{id}/assign {teamId}
    API->>DB: load order + team
    API->>API: team.category == service.category? (BR-04) else 422
    API->>SM: canTransition(NEW → CONFIRMED)? else 409
    API->>DB: BEGIN · UPDATE order · INSERT history · COMMIT
    API-->>A: 200 order
    API-)N: OrderStatusChanged (async)
    N-)N: push to customer devices
```

## 5. Cross-Cutting Concerns

| Concern | Approach |
|---|---|
| **Authentication** | JWT access token (15 min) + rotating refresh token (30 days). See [ADR-0004](../adr/0004-authentication.md). |
| **Authorization** | Global `JwtAuthGuard` + `@Roles('ADMIN')` decorator. Ownership checks in services (a customer only sees their own orders). |
| **Validation** | `ValidationPipe` with `class-validator` DTOs, `whitelist: true` (unknown fields rejected). |
| **Errors** | One format for all errors: **RFC 9457 Problem Details** (`application/problem+json`). See [api-design.md](api-design.md#errors). |
| **Transactions** | Any write touching more than one table (order + history) runs in a Prisma transaction. |
| **Concurrency** | Status changes use optimistic locking (`version` column) so two admins can't apply conflicting changes. |
| **Time** | Stored in UTC (`timestamptz`). Business time zone **Asia/Riyadh** (UTC+3) used for booking rules. |
| **Money** | Stored as integer **halalas** (1 SAR = 100 halalas). Never floating point. |
| **i18n** | Catalog content stored in AR + EN columns. API returns both; clients pick by locale. Error messages have stable `code`s that clients translate. |
| **Logging** | Structured JSON (pino), request ID on every log line, phone numbers masked. |
| **Config** | Environment variables validated at startup; app refuses to start if config is invalid. |
| **API docs** | OpenAPI spec is the contract ([openapi.yaml](api/openapi.yaml)). Swagger UI served at `/docs` outside production. Dart client for Flutter generated from the spec. |

## 6. Environments

| Environment | Purpose | Data |
|---|---|---|
| `local` | Development on a laptop with Docker Compose | Seed data |
| `staging` | Testing before release; deployed automatically from `main` | Seed / test data |
| `production` | Real users; deployed from a tagged release | Real data |

Hosting for `staging`: [ADR-0008](../adr/0008-staging-hosting.md) and [ADR-0009](../adr/0009-api-on-vercel.md) (API and dashboard on Vercel, PostgreSQL on Neon, all free plans). `production` is not deployed in Release 1.0.

## 7. Future Evolution
- **Technician app:** a third client of the same API with a `TECHNICIAN` role.
- **Background jobs / caching:** add Redis + a job queue (BullMQ) when notifications or reports need it.
- **Extracting services:** module boundaries allow splitting e.g. `notifications` into its own service later, if scale ever requires it.
