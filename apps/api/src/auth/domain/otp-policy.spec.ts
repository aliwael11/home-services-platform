import {
  OTP_POLICY,
  generateOtp,
  hashOtp,
  otpMatches,
  resendWaitMs,
} from './otp-policy';

const PEPPER = 'p'.repeat(32);
const PHONE = '+966551234567';

describe('generateOtp', () => {
  it('returns 6 digits, keeping leading zeros', () => {
    for (let i = 0; i < 200; i++) {
      expect(generateOtp()).toMatch(/^\d{6}$/);
    }
  });
});

describe('hashOtp / otpMatches', () => {
  const hash = hashOtp(PHONE, '123456', PEPPER);

  it('never stores the code itself', () => {
    expect(hash).not.toContain('123456');
    expect(hash).toMatch(/^[0-9a-f]{64}$/);
  });

  it('matches the right code only', () => {
    expect(otpMatches(PHONE, '123456', hash, PEPPER)).toBe(true);
    expect(otpMatches(PHONE, '123457', hash, PEPPER)).toBe(false);
  });

  it('is bound to the phone number and the pepper', () => {
    expect(otpMatches('+966559999999', '123456', hash, PEPPER)).toBe(false);
    expect(otpMatches(PHONE, '123456', hash, 'x'.repeat(32))).toBe(false);
  });
});

describe('resendWaitMs', () => {
  const now = new Date('2026-12-03T10:00:00Z');

  it('is 0 when no code was sent before', () => {
    expect(resendWaitMs(null, now)).toBe(0);
  });

  it('counts down the 60 s cooldown', () => {
    const sent = new Date(now.getTime() - 20_000);
    expect(resendWaitMs(sent, now)).toBe(OTP_POLICY.resendCooldownMs - 20_000);
  });

  it('is 0 once the cooldown has passed', () => {
    const sent = new Date(now.getTime() - 61_000);
    expect(resendWaitMs(sent, now)).toBe(0);
  });
});
