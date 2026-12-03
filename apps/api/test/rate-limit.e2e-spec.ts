import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types';
import type { ProblemDetails } from '../src/common/errors/problem-details.filter';

/**
 * NFR-SEC-06: auth endpoints are limited per client IP.
 * Its own app with a tiny limit, behind a trusted local proxy (like the dashboard),
 * so the client IP comes from X-Forwarded-For.
 */
describe('Per-IP rate limit on auth endpoints (e2e)', () => {
  let app: INestApplication<App>;
  const LIMIT = 3;

  const refreshFrom = (ip: string) =>
    request(app.getHttpServer())
      .post('/api/v1/auth/refresh')
      .set('X-Forwarded-For', ip)
      .send({ refreshToken: 'not-a-real-token' });

  beforeAll(async () => {
    process.env.AUTH_RATE_LIMIT_PER_IP = String(LIMIT);
    process.env.TRUST_PROXY = 'loopback';
    // Imported after the env is set: the config is read when AppModule loads.
    const { createTestApp } = await import('./helpers.js');
    ({ app } = await createTestApp());
  });

  afterAll(async () => {
    await app.close();
  });

  it(`allows ${LIMIT} calls per IP, then answers 429 with Retry-After`, async () => {
    for (let i = 0; i < LIMIT; i++)
      await refreshFrom('203.0.113.1').expect(401);

    const blocked = await refreshFrom('203.0.113.1').expect(429);
    expect((blocked.body as ProblemDetails).code).toBe('RATE_LIMITED');
    expect(Number(blocked.headers['retry-after'])).toBeGreaterThan(0);
  });

  it('counts each client IP separately', async () => {
    await refreshFrom('203.0.113.2').expect(401);
  });
});
