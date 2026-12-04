import request from 'supertest';
import type { TestApp } from './helpers';

/**
 * APP_ENV (ADR-0008, Sprint 6). The environment is read when AppModule is first
 * imported, so each case sets process.env and then imports the app in its own
 * module registry. The variables are restored afterwards, because e2e files share
 * one process (runInBand).
 */
const DEMO_PHONE = '0551234567';
const DEMO_CODE = '987654';
const OTHER_PHONE = '0559876543';

const KEYS = [
  'NODE_ENV',
  'APP_ENV',
  'DEMO_OTP_PHONES',
  'DEMO_OTP_CODE',
] as const;

function withEnv(values: Partial<Record<(typeof KEYS)[number], string>>) {
  const saved = Object.fromEntries(KEYS.map((k) => [k, process.env[k]]));
  Object.assign(process.env, values);
  return () => {
    for (const k of KEYS) {
      if (saved[k] === undefined) delete process.env[k];
      else process.env[k] = saved[k];
    }
  };
}

describe('APP_ENV=staging: demo login (e2e)', () => {
  let t: TestApp;
  let restoreEnv: () => void;

  const http = () => request(t.app.getHttpServer());
  const requestCode = (phone: string) =>
    http().post('/api/v1/auth/otp/request').send({ phone });
  const verify = (phone: string, code: string) =>
    http().post('/api/v1/auth/otp/verify').send({ phone, code });

  beforeAll(async () => {
    restoreEnv = withEnv({
      APP_ENV: 'staging',
      DEMO_OTP_PHONES: DEMO_PHONE,
      DEMO_OTP_CODE: DEMO_CODE,
    });
    await jest.isolateModulesAsync(async () => {
      const { createTestApp, resetDatabase } = await import('./helpers.js');
      t = await createTestApp();
      await resetDatabase(t.prisma);
    });
  });

  afterAll(async () => {
    await t.app.close();
    restoreEnv();
  });

  it('a demo number logs in with the demo code', async () => {
    await requestCode(DEMO_PHONE).expect(204);
    expect(t.sms.lastCode()).toBe(DEMO_CODE);
    await verify(DEMO_PHONE, DEMO_CODE).expect(200);
  });

  it('the usual OTP rules still apply to a demo number', async () => {
    await requestCode(DEMO_PHONE).expect(429); // 60 s since the last code
  });

  it('any other number still gets a random code', async () => {
    await requestCode(OTHER_PHONE).expect(204);
    const code = t.sms.lastCode();
    expect(code).toMatch(/^\d{6}$/);
    if (code !== DEMO_CODE) await verify(OTHER_PHONE, DEMO_CODE).expect(401);
    await verify(OTHER_PHONE, code).expect(200);
  });
});

describe('APP_ENV=production refuses demo settings (e2e)', () => {
  const boot = async () => {
    await jest.isolateModulesAsync(async () => {
      const { createTestApp } = await import('./helpers.js');
      const t = await createTestApp();
      await t.app.close();
    });
  };

  it.each([
    ['console SMS and no-op push', {}, /SMS_PROVIDER=console is not allowed/],
    [
      'a demo OTP',
      { DEMO_OTP_PHONES: DEMO_PHONE, DEMO_OTP_CODE: DEMO_CODE },
      /only allowed with APP_ENV=staging/,
    ],
  ])('does not start with %s', async (_name, extra, error) => {
    const restore = withEnv({
      NODE_ENV: 'production',
      APP_ENV: 'production',
      ...extra,
    });
    try {
      await expect(boot()).rejects.toThrow(error);
    } finally {
      restore();
    }
  });
});
