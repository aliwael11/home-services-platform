# ADR-0007: Stay on the current major versions for Release 1.0

- **Status:** Accepted
- **Date:** 2026-12-04

## Context
Dependabot opened major-version upgrades during Sprints 1–4: Next.js 16, NestJS 12, ESLint 10 and `@types/node` 25. They were closed while the sprints focused on stories, and "one group at a time" was carried as a retro action three sprints in a row without being done (Sprint 4 retro).

Release 1.0 has one sprint of stories left (Sprint 5), then Phase 4: testing, deployment and the demo. A major upgrade at this point changes framework behaviour (routing, caching, lint rules) under code that is already tested by hand, and would need a new round of manual checks across all apps.

## Decision
- Release 1.0 ships on the current majors: **Next.js 15, React 19, NestJS 11, ESLint 9, Prisma 7**, Node.js 24.
- Dependabot keeps sending **minor and patch** updates, including security fixes, so the stack stays patched.
- **Major** updates for the framework groups (`@nestjs/*`, `next`, `eslint`) are ignored in `.github/dependabot.yml` until after Release 1.0.
- After the release, each major is planned as its own backlog item, one group per sprint, with time for a full manual run.

## Consequences
- The release is built and tested on one stable set of versions.
- Security fixes still arrive, because they ship as minor or patch releases of the current majors.
- Some technical debt builds up. It is tracked as backlog items, and the ignore rules are removed from `dependabot.yml` after the release so the majors show up again.

## Update (2026-12-04, Sprint 6)
The Product Owner reviewed the remaining Dependabot majors once (Sprint 5 retro action):
- **commitlint 21** ([#75](https://github.com/aliwael11/home-services-platform/pull/75), [#76](https://github.com/aliwael11/home-services-platform/pull/76)): merged. It is a development tool only, CI was green, and the commit-message check runs on every PR, so a break would show at once.
- **TypeScript 7** ([#77](https://github.com/aliwael11/home-services-platform/pull/77)): deferred. CI failed because TypeScript 7 removed the `baseUrl` option (`TS5102`) that the API's `tsconfig.json` uses. `typescript` majors are now ignored in `dependabot.yml` too, and the upgrade goes to the backlog for after Release 1.0, with the other majors.

## Update (2026-12-23, Sprint 9)
- **Next.js 16** ([#146](https://github.com/aliwael11/home-services-platform/issues/146)): upgraded from 15.5 to 16.5, the first framework major after the release. `middleware.ts` became `proxy.ts`, which runs on Node.js instead of the edge runtime, and ESLint uses the native flat config. No page had to change. The `next` ignore rules are removed from `dependabot.yml`.
- **NestJS 12, ESLint 10 and TypeScript 7** stay ignored, one group per sprint.
