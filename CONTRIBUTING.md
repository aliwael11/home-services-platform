# Contributing — AL TAMAYOZ

This project follows the same workflow a product team would use, even with one developer.

## 1. Repository layout

```
apps/
├── api/         NestJS + Prisma + PostgreSQL   (npm workspace)
├── dashboard/   Next.js admin dashboard        (npm workspace)
└── mobile/      Flutter customer app           (Dart, managed with flutter/pub)
docs/            Requirements, design, ADRs
.github/         CI workflows, PR and issue templates
```

## 2. Getting started

Prerequisites: Node.js 24 (see `.nvmrc`), Docker Desktop, Flutter SDK (stable).

```bash
cp .env.example .env          # then set a local password
npm install                   # installs api + dashboard workspaces
npm run db:up                 # starts PostgreSQL in Docker
npm run dev:api               # http://localhost:3000/api/v1
npm run dev:dashboard         # http://localhost:3001
cd apps/mobile && flutter run
```

## 3. Workflow: GitHub Flow

1. Every piece of work starts as a **GitHub Issue** (usually a user story, e.g. `US-06`).
2. Create a short-lived branch from `main`:

   | Type | Branch name |
   |---|---|
   | Feature | `feat/US-06-create-order` |
   | Bug fix | `fix/123-otp-expiry` |
   | Docs | `docs/api-errors` |
   | Chore / tooling | `chore/ci-cache` |

3. Commit in small steps using **Conventional Commits** (below).
4. Open a **Pull Request** to `main` using the PR template. Link the issue (`Closes #12`).
5. CI must pass. Review your own diff before merging (as if someone else wrote it).
6. **Squash merge** into `main`, delete the branch.

`main` is always deployable. Direct pushes to `main` are blocked by branch protection.

## 4. Commit messages: Conventional Commits

```
<type>(<scope>): <short summary in imperative mood>

[optional body: what and why, not how]

[optional footer: Closes #12, BREAKING CHANGE: ...]
```

| Type | Use for |
|---|---|
| `feat` | A new feature |
| `fix` | A bug fix |
| `docs` | Documentation only |
| `refactor` | Code change that neither fixes a bug nor adds a feature |
| `test` | Adding or fixing tests |
| `chore` | Tooling, dependencies, config |
| `ci` | CI pipeline changes |

Scopes: `api`, `dashboard`, `mobile`, `docs`, `repo`.

Examples:

```
feat(api): add order state machine
fix(mobile): keep OTP timer running in background
docs(adr): record authentication decision
```

These messages are validated by commitlint on commit and are later used to generate the CHANGELOG.

## 5. Definition of Done
See [user-stories.md](docs/01-requirements/user-stories.md#definition-of-done-applies-to-every-story). In short: reviewed PR, tests for the acceptance criteria, CI green, OpenAPI updated, works in Arabic (RTL) and English, no secrets committed.

## 6. Architecture decisions
Significant technical decisions are recorded as ADRs in [`docs/adr/`](docs/adr/). Propose a new ADR in the same PR as the change it justifies.
