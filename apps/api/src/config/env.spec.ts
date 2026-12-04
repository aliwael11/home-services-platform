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
      PORT: 3000,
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
});
