# ADR-0005: Monorepo tooling and development workflow

- **Status:** Accepted
- **Date:** 2026-12-03

## Context
[ADR-0002](0002-technology-stack.md) chose a monorepo with three apps in two ecosystems: TypeScript (API, dashboard) and Dart (mobile). We need to decide how to manage dependencies, scripts and the Git workflow.

## Decision

### Tooling
- **npm workspaces** for the two TypeScript apps (`apps/api`, `apps/dashboard`). One `npm install` at the root, one lockfile.
- **Flutter's own tooling** (`flutter pub`) for `apps/mobile`. It is not part of the npm workspace.
- **No Turborepo/Nx for now.** With two TS apps, plain workspace scripts are enough. Revisit if build times grow.
- **Docker Compose** for local infrastructure (PostgreSQL).
- **husky + commitlint** to enforce Conventional Commits locally.

### Workflow
- **GitHub Flow**: short-lived branches from `main`, Pull Requests, squash merge. See [CONTRIBUTING.md](../../CONTRIBUTING.md).
- **CI (GitHub Actions)** runs per app, only when that app's files change (path filters): lint, type-check, test, build. The OpenAPI spec is linted on every change to it.
- **Branch protection** on `main`: PR required, CI must pass.
- **Dependabot** for weekly dependency updates (npm, pub, GitHub Actions).
- **Issues + GitHub Projects** board for planning; each user story is an issue with labels for epic, app and priority.

## Alternatives considered

| Option | Why not |
|---|---|
| pnpm workspaces | Faster and stricter, but needs an extra tool. npm workspaces come with Node and are enough at this size. |
| Turborepo / Nx | Caching and task graphs pay off with many packages; overhead now. |
| Git Flow (develop, release branches) | Built for scheduled releases of versioned software. GitHub Flow fits continuous delivery and a small team. |
| Separate repositories | See ADR-0002. |

## Consequences
- ✅ Simple setup: Node + Docker + Flutter, three commands to start.
- ✅ CI stays fast because only changed apps are checked.
- ⚠️ Two toolchains (npm and pub) to keep updated; Dependabot covers both.
