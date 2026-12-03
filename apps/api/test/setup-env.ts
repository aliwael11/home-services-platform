// Quiet, deterministic settings for e2e tests. Real env vars (e.g. DATABASE_URL in CI) still win.
process.env.NODE_ENV ??= 'test';
process.env.LOG_LEVEL ??= 'silent';
