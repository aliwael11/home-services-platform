# Load test

| Field | Value |
|---|---|
| Date | 2026-12-23, [Sprint 9](../04-sprints/sprint-09.md) ([#144](https://github.com/aliwael11/home-services-platform/issues/144)) |
| Target | NFR-PERF-01: p95 under **300 ms** for reads and **500 ms** for writes |
| Tool | [k6](https://k6.io) 2.1, script in `apps/api/test/load/` |
| Data | 5,000 customers and 50,000 orders over a year, in a database of its own |
| Machine | One Mac (Apple M4) runs the API as a production build, PostgreSQL in Docker, and k6 |

## Result

Both loads met the target, with no failed request out of 6,280.

| Load | Reads, p95 | Writes, p95 |
|---|---|---|
| Normal: 50 per second for 25 s | 29 ms | 21 ms |
| Busy: 200 per second for 20 s | 19 ms | 13 ms |

| Request | Median | p95 | Slowest |
|---|---|---|---|
| Services | 2 ms | 4 ms | 18 ms |
| One service | 2 ms | 4 ms | 6 ms |
| Time slots | 1 ms | 2 ms | 3 ms |
| My orders | 5 ms | 10 ms | 27 ms |
| One order | 3 ms | 6 ms | 17 ms |
| Book an order | 9 ms | 17 ms | 33 ms |
| Dashboard: orders, 50 rows | 20 ms | 33 ms | 55 ms |
| Dashboard: search | 16 ms | 30 ms | 59 ms |
| Dashboard: key numbers | 6 ms | 11 ms | 21 ms |
| Dashboard: reports | 5 ms | 10 ms | 16 ms |

The dashboard's orders table is the slowest: it sorts all orders by creation date without an index. At 50,000 orders it is still nine times under the target, so no index was added. Look again when the table is much bigger.

## What this does not show

- **Production speed.** Everything ran on one fast machine with no network between the parts. Real hosting adds network time and has a slower processor. Repeat the test there before going live.
- **Login.** Logins are rate limited, so the test signs its own tokens.
- **A long run.** It lasted 47 seconds.

## Run it again

Needs k6, the Docker database (`npm run db:up`) and `apps/api/.env`. It creates the database `altamayoz_load` again on every run, never touches your local data, and refuses any API that is not on `localhost`.

```bash
apps/api/test/load/run.sh
```
