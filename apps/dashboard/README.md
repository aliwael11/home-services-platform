# AL TAMAYOZ — Admin Dashboard (Next.js)

Arabic-only (RTL) admin dashboard: orders (D2/D3), services and prices (D4), teams (D5) and reports (D6). Server components and server actions; the browser never talks to the API directly, and the session lives in HttpOnly cookies ([ADR-0004](../../docs/adr/0004-authentication.md)).

```bash
cp apps/dashboard/.env.example apps/dashboard/.env.local   # from the repository root
npm run dev:dashboard                                     # http://localhost:3001 (the API on :3000)
npm run test -w apps/dashboard && npm run lint -w apps/dashboard
```

| Variable | Meaning |
|---|---|
| `API_URL` | Where the dashboard's server reaches the API. A production build refuses plain `http://` except localhost |
| `TRUSTED_PROXY_HOPS` | Proxies that set `X-Forwarded-For` (0 locally, 1 on Vercel) |

Staging runs on Vercel: [staging-setup.md](../../docs/06-operations/staging-setup.md) ([ADR-0008](../../docs/adr/0008-staging-hosting.md)).
