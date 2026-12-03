# ADR-0001: Record architecture decisions

- **Status:** Accepted
- **Date:** 2026-12-03

## Context
Technical decisions (frameworks, database, auth approach, deployment) shape the project for a long time. Without a record, the reasons behind them get lost, and future contributors (or a future me) can't tell whether a decision still makes sense.

## Decision
We record every significant technical decision as an **Architecture Decision Record (ADR)** in `docs/adr/`, using the lightweight format by Michael Nygard:

- File name: `NNNN-short-title.md` (sequential number)
- Sections: **Status**, **Context**, **Decision**, **Alternatives considered**, **Consequences**
- Status values: `Proposed` → `Accepted` → (`Deprecated` | `Superseded by ADR-XXXX`)
- ADRs are **immutable** once accepted. To change a decision, write a new ADR that supersedes the old one.

## Consequences
- Decisions are reviewable in Pull Requests like code.
- New contributors can read the history of "why" in one place.
- Small overhead per decision; only significant ones get an ADR.
