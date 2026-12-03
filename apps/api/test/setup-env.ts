// Quiet, deterministic settings for e2e tests. Real env vars (e.g. DATABASE_URL in CI) still win.
process.env.NODE_ENV ??= 'test';
process.env.LOG_LEVEL ??= 'silent';
// Many auth calls come from one test IP; the per-IP limit is covered by its own test.
process.env.AUTH_RATE_LIMIT_PER_IP ??= '1000';
