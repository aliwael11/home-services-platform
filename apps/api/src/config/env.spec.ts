import { validateEnv } from './env';

describe('validateEnv', () => {
  const valid = {
    DATABASE_URL: 'postgresql://u:p@localhost:5432/db',
    JWT_SECRET: 'j'.repeat(32),
    OTP_PEPPER: 'p'.repeat(32),
  };

  it('applies defaults', () => {
    expect(validateEnv(valid)).toEqual({
      NODE_ENV: 'development',
      APP_ENV: 'local',
      PORT: 3000,
      DEMO_OTP_PHONES: [],
      LOG_LEVEL: 'info',
      SMS_PROVIDER: 'console',
      PUSH_PROVIDER: 'noop',
      AUTH_RATE_LIMIT_PER_IP: 20,
      TRUST_PROXY: false,
      SLOTS_START_HOUR: 8,
      SLOTS_END_HOUR: 20,
      SLOT_LENGTH_HOURS: 2,
      ...valid,
    });
  });

  it('refuses working hours too short for one slot', () => {
    expect(() =>
      validateEnv({ ...valid, SLOTS_START_HOUR: '19', SLOTS_END_HOUR: '20' }),
    ).toThrow(/at least one slot/);
  });

  it.each([
    ['1', 1],
    ['loopback', 'loopback'],
    ['10.0.0.0/8', '10.0.0.0/8'],
    ['false', false],
    ['0', false],
  ])('reads TRUST_PROXY=%s', (raw, parsed) => {
    expect(validateEnv({ ...valid, TRUST_PROXY: raw }).TRUST_PROXY).toBe(
      parsed,
    );
  });

  it('refuses TRUST_PROXY=true (any client could fake its IP)', () => {
    expect(() => validateEnv({ ...valid, TRUST_PROXY: 'true' })).toThrow(
      /TRUST_PROXY/,
    );
  });

  it('coerces PORT from a string', () => {
    expect(validateEnv({ ...valid, PORT: '8080' }).PORT).toBe(8080);
  });

  it('turns error tracking off for an empty SENTRY_DSN, and refuses a wrong one', () => {
    const dsn = (SENTRY_DSN: string) =>
      validateEnv({ ...valid, SENTRY_DSN }).SENTRY_DSN;
    expect(dsn('')).toBeUndefined();
    expect(dsn('https://key@o1.ingest.de.sentry.io/2')).toMatch(/^https/);
    expect(() => dsn('key')).toThrow(/SENTRY_DSN/);
  });

  it('fails fast when DATABASE_URL is missing', () => {
    expect(() => validateEnv({})).toThrow(/DATABASE_URL/);
  });

  it('rejects a non-postgres URL', () => {
    expect(() => validateEnv({ ...valid, DATABASE_URL: 'mysql://x' })).toThrow(
      /postgresql/,
    );
  });

  it('rejects short secrets', () => {
    expect(() => validateEnv({ ...valid, JWT_SECRET: 'short' })).toThrow(
      /JWT_SECRET/,
    );
  });

  it('refuses the console SMS adapter in production', () => {
    expect(() => validateEnv({ ...valid, NODE_ENV: 'production' })).toThrow(
      /SMS_PROVIDER/,
    );
  });

  describe('push (US-20)', () => {
    const fcm = {
      PUSH_PROVIDER: 'fcm',
      FCM_PROJECT_ID: 'altamayoz',
      FCM_CLIENT_EMAIL: 'push@altamayoz.iam.gserviceaccount.com',
      FCM_PRIVATE_KEY:
        '-----BEGIN PRIVATE KEY-----\\nabc\\n-----END PRIVATE KEY-----',
    };

    it('refuses the noop push adapter in production', () => {
      expect(() =>
        // Only the console SMS adapter exists yet, so production also fails on SMS.
        validateEnv({ ...valid, NODE_ENV: 'production' }),
      ).toThrow(/PUSH_PROVIDER=noop is not allowed/);
    });

    it('fcm needs the whole service account', () => {
      expect(() =>
        validateEnv({ ...valid, ...fcm, FCM_PRIVATE_KEY: undefined }),
      ).toThrow(/needs FCM_PROJECT_ID, FCM_CLIENT_EMAIL and FCM_PRIVATE_KEY/);
    });

    it('turns \\n escapes in the private key into new lines', () => {
      expect(validateEnv({ ...valid, ...fcm }).FCM_PRIVATE_KEY).toBe(
        '-----BEGIN PRIVATE KEY-----\nabc\n-----END PRIVATE KEY-----',
      );
    });
  });

  describe('APP_ENV and the staging demo (ADR-0008)', () => {
    const prodBuild = { ...valid, NODE_ENV: 'production' };
    const demo = {
      DEMO_OTP_PHONES: '0551234567, +966500000001',
      DEMO_OTP_CODE: '123456',
    };

    it('staging allows the console SMS and no-op push in a production build', () => {
      const env = validateEnv({ ...prodBuild, APP_ENV: 'staging' });
      expect(env).toMatchObject({
        APP_ENV: 'staging',
        SMS_PROVIDER: 'console',
        PUSH_PROVIDER: 'noop',
      });
    });

    it('APP_ENV=production refuses the console SMS, even outside a production build', () => {
      expect(() =>
        validateEnv({ ...valid, APP_ENV: 'production', PUSH_PROVIDER: 'fcm' }),
      ).toThrow(/SMS_PROVIDER=console is not allowed/);
    });

    it('APP_ENV=production refuses the no-op push', () => {
      expect(() =>
        validateEnv({ ...prodBuild, APP_ENV: 'production' }),
      ).toThrow(/PUSH_PROVIDER=noop is not allowed/);
    });

    it('a production build without APP_ENV still refuses both (APP_ENV defaults to local)', () => {
      expect(() => validateEnv(prodBuild)).toThrow(/SMS_PROVIDER=console/);
      expect(() => validateEnv(prodBuild)).toThrow(/PUSH_PROVIDER=noop/);
    });

    it('reads the demo phones as E.164 on staging', () => {
      const env = validateEnv({ ...prodBuild, APP_ENV: 'staging', ...demo });
      expect(env.DEMO_OTP_PHONES).toEqual(['+966551234567', '+966500000001']);
      expect(env.DEMO_OTP_CODE).toBe('123456');
    });

    it.each(['local', 'production'])(
      'refuses the demo OTP with APP_ENV=%s',
      (appEnv) => {
        expect(() =>
          validateEnv({ ...valid, APP_ENV: appEnv, ...demo }),
        ).toThrow(/only allowed with APP_ENV=staging/);
      },
    );

    it('needs the demo phones and the demo code together', () => {
      expect(() =>
        validateEnv({ ...valid, APP_ENV: 'staging', DEMO_OTP_CODE: '123456' }),
      ).toThrow(/must be set together/);
      expect(() =>
        validateEnv({
          ...valid,
          APP_ENV: 'staging',
          DEMO_OTP_PHONES: '0551234567',
        }),
      ).toThrow(/must be set together/);
    });

    it('rejects a bad demo phone or code', () => {
      expect(() =>
        validateEnv({
          ...valid,
          APP_ENV: 'staging',
          ...demo,
          DEMO_OTP_PHONES: '12345',
        }),
      ).toThrow(/Saudi mobile numbers/);
      expect(() =>
        validateEnv({
          ...valid,
          APP_ENV: 'staging',
          ...demo,
          DEMO_OTP_CODE: '12ab56',
        }),
      ).toThrow(/6 digits/);
    });
  });
});
