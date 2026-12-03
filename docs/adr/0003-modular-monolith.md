# ADR-0003: Modular monolith for the backend

- **Status:** Accepted
- **Date:** 2026-12-03

## Context
The backend serves two clients and contains several business areas: authentication, catalog, orders, teams, notifications and reports. We need to decide how to structure and deploy it.

Drivers:
- One developer, limited time and hosting budget.
- Strong consistency needed between orders, catalog and teams (e.g. assigning a team and changing status in one transaction).
- Traffic expected to be modest (a regional company), so independent scaling of parts is not needed.
- We still want clear boundaries so the code stays maintainable and could be split later.

## Decision
Build the API as a **modular monolith**: one NestJS application, one deployable, one PostgreSQL database, organized into **feature modules** (`auth`, `users`, `catalog`, `orders`, `teams`, `notifications`, `reports`).

Rules:
1. A module exposes a public service. Other modules use that service, **never** another module's repository or tables directly.
2. Inside a module, layers are: controller → application service → domain → repository (see [architecture.md §3.1](../02-design/architecture.md#31-layers-inside-a-module)).
3. Core business rules (e.g. the order state machine) are plain TypeScript in `domain/`, with no NestJS or Prisma imports, and fully unit-tested.
4. Side effects in other modules (e.g. sending a push after a status change) are triggered by **domain events** (`OrderStatusChanged`) via NestJS's event emitter, not by direct calls.

## Alternatives considered

| Option | Why not |
|---|---|
| Microservices | Network calls, distributed transactions, multiple deployments and monitoring: large operational cost with no benefit at this scale. |
| Unstructured monolith (organized by technical layer: all controllers in one folder, all services in another) | Simple at first, but features get tangled and boundaries erode as the code grows. |
| Serverless functions | Cold starts, harder local development, and business rules spread over many functions. |

## Consequences
- ✅ Simple to develop, test, deploy and debug: one process, one database, real transactions.
- ✅ Module boundaries and events make it possible to extract a service later if needed.
- ⚠️ Boundaries are enforced by convention and code review. We may add a lint rule (e.g. `eslint-plugin-boundaries`) to enforce rule 1 automatically.
- ⚠️ The whole API scales as one unit. Acceptable at the expected load.
