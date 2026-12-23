# ADR-0010: Encrypted database backups in GitHub Actions

- **Status:** Accepted
- **Date:** 2026-12-23

## Context
NFR-REL-03 asks for a daily backup and a tested restore. The staging database is on Neon's free plan, which can go back **6 hours** only, allows one manual snapshot, and has no scheduled backups ([plans](https://neon.com/docs/introduction/plans), read on 2026-12-23). No paid accounts for now.

| Option | For | Against |
|---|---|---|
| **GitHub Actions, encrypted artifact** | Free, automatic, no new account, keeps up to 90 days | The repository is public, so any signed-in GitHub user can download an artifact. The database address becomes a GitHub secret |
| A command on the Product Owner's computer | Nothing leaves the computer | Not daily, and easy to forget |
| Paid Neon plan | Restore to any minute | Costs money |

## Decision
- A scheduled workflow runs **every day**: `pg_dump`, then a **restore into a throwaway database inside the same job**, then a comparison of row counts, then encryption, then upload. A dump that can't be restored fails the job.
- **Encrypted with a public key** that is in the repository. The private key stays with the Product Owner, so neither GitHub nor the workflow can open a backup.
- Kept for **30 days**.
- Login codes, sessions and notification addresses are left out: they are of no use after a restore.
- The workflow uses a **read-only database user**, and runs only on a schedule or by hand, never for a pull request.

## Consequences
- This changes one line of [ADR-0008](0008-staging-hosting.md): one secret, the read-only database address, now also lives in GitHub Actions.
- **If the private key is lost, the backups are useless.** The guide asks for two copies in two places.
- GitHub can delay or skip a scheduled run, and **turns the schedule off after 60 days without activity** in a public repository ([docs](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows)). Good enough for staging, not for production.
- Up to a day of data can be lost.
- A deleted account stays in older backups for up to 30 days. The privacy policy has to say so, and a restore has to repeat the deletions made since.
- Production should use the paid host's own backups. The restore steps stay useful there.
