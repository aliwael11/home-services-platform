import { Controller, Get, INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import request from 'supertest';
import { App } from 'supertest/types';
import { CurrentUser } from '../src/auth/current-user.decorator';
import type { AuthUser } from '../src/auth/current-user.decorator';
import type { ProblemDetails } from '../src/common/errors/problem-details.filter';
import { PrismaService } from '../src/prisma/prisma.service';
import { createTestApp, FakeSmsSender, resetDatabase } from './helpers';

/** Test-only protected route: no @Public(), so the global JWT guard applies. */
@Controller('test-whoami')
class WhoAmIController {
  @Get()
  whoami(@CurrentUser() user: AuthUser): AuthUser {
    return user;
  }
}

interface LoginBody {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  isNewUser: boolean;
  user: { id: string; phone: string; role: string; fullName: string | null };
}

const PHONE = '0551234567';
const PHONE_E164 = '+966551234567';

describe('US-01 OTP login (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let jwt: JwtService;
  let sms: FakeSmsSender;

  const http = () => request(app.getHttpServer());
  const problem = (res: request.Response) => res.body as ProblemDetails;
  const requestCode = (phone = PHONE) =>
    http().post('/api/v1/auth/otp/request').send({ phone });
  const verify = (code: string, phone = PHONE) =>
    http().post('/api/v1/auth/otp/verify').send({ phone, code });
  /** Moves the latest code back in time, to skip the 60 s resend cooldown. */
  const ageLatestCode = (ms: number) =>
    prisma.$executeRaw`UPDATE otp_codes SET created_at = created_at - make_interval(secs => ${ms / 1000}) WHERE phone = ${PHONE_E164}`;
  const wrongCode = () => (sms.lastCode() === '000000' ? '111111' : '000000');

  beforeAll(async () => {
    ({ app, prisma, sms } = await createTestApp([WhoAmIController]));
    jwt = app.get(JwtService);
  });

  beforeEach(async () => {
    sms.sent.length = 0;
    await resetDatabase(prisma);
  });

  afterAll(async () => {
    await app.close();
  });

  describe('POST /auth/otp/request', () => {
    it('sends a 6-digit code and stores only its hash', async () => {
      await requestCode().expect(204);

      expect(sms.sent).toHaveLength(1);
      expect(sms.sent[0].to).toBe(PHONE_E164);
      const code = sms.lastCode();
      const stored = await prisma.otpCode.findFirstOrThrow();
      expect(stored.phone).toBe(PHONE_E164);
      expect(stored.codeHash).not.toContain(code);
    });

    it('rejects an invalid number without sending anything', async () => {
      const res = await requestCode('12345').expect(400);
      expect(problem(res).code).toBe('VALIDATION_FAILED');
      expect(sms.sent).toHaveLength(0);
    });

    it('requires 60 seconds between two codes', async () => {
      await requestCode().expect(204);
      const res = await requestCode().expect(429);
      expect(problem(res).code).toBe('RATE_LIMITED');
      expect(Number(res.headers['retry-after'])).toBeGreaterThan(0);
      expect(Number(res.headers['retry-after'])).toBeLessThanOrEqual(60);

      await ageLatestCode(61_000);
      await requestCode().expect(204);
    });

    it('allows at most 5 codes per hour per number', async () => {
      for (let i = 0; i < 5; i++) {
        await requestCode().expect(204);
        await ageLatestCode(61_000);
      }
      const res = await requestCode().expect(429);
      expect(problem(res).code).toBe('RATE_LIMITED');
    });
  });

  describe('POST /auth/otp/verify', () => {
    it('logs in and creates the account on first login', async () => {
      await requestCode();
      const res = await verify(sms.lastCode()).expect(200);
      const body = res.body as LoginBody;

      expect(body.isNewUser).toBe(true);
      expect(body.expiresIn).toBe(900);
      expect(body.accessToken.split('.')).toHaveLength(3); // JWT
      expect(body.refreshToken.length).toBeGreaterThan(30);
      expect(body.user).toMatchObject({
        phone: PHONE_E164,
        role: 'CUSTOMER',
        fullName: null,
      });
      expect(await prisma.user.count()).toBe(1);
    });

    it('logs the same customer in again without creating a new account', async () => {
      await requestCode();
      const first = (await verify(sms.lastCode())).body as LoginBody;
      await ageLatestCode(61_000);
      await requestCode();
      const second = (await verify(sms.lastCode()).expect(200))
        .body as LoginBody;

      expect(second.isNewUser).toBe(false);
      expect(second.user.id).toBe(first.user.id);
      expect(await prisma.user.count()).toBe(1);
    });

    it('accepts the E.164 form of the same number', async () => {
      await requestCode();
      await verify(sms.lastCode(), PHONE_E164).expect(200);
    });

    it('rejects a wrong code', async () => {
      await requestCode();
      const res = await verify(wrongCode()).expect(401);
      expect(problem(res).code).toBe('AUTH_INVALID_OTP');
    });

    it('rejects an expired code (older than 5 minutes)', async () => {
      await requestCode();
      await prisma.otpCode.updateMany({
        data: { expiresAt: new Date(Date.now() - 1000) },
      });
      const res = await verify(sms.lastCode()).expect(401);
      expect(problem(res).code).toBe('AUTH_INVALID_OTP');
    });

    it('accepts a code only once', async () => {
      await requestCode();
      const code = sms.lastCode();
      await verify(code).expect(200);
      await verify(code).expect(401);
    });

    it('locks the number for 15 minutes after 5 wrong codes', async () => {
      await requestCode();
      const right = sms.lastCode();
      for (let i = 0; i < 4; i++) await verify(wrongCode()).expect(401);

      const fifth = await verify(wrongCode()).expect(429);
      expect(problem(fifth).code).toBe('AUTH_ACCOUNT_LOCKED');
      expect(Number(fifth.headers['retry-after'])).toBe(15 * 60);

      // Even the right code and a new code are refused while locked.
      await verify(right).expect(429);
      await ageLatestCode(61_000);
      const again = await requestCode().expect(429);
      expect(problem(again).code).toBe('AUTH_ACCOUNT_LOCKED');
    });

    it('compares no more than 5 codes when many guesses arrive together', async () => {
      await requestCode();
      const guesses = await Promise.all(
        Array.from({ length: 15 }, () => verify(wrongCode())),
      );
      // 4 wrong codes, then the 5th locks; the other 10 are refused without a comparison.
      expect(guesses.filter((r) => r.status === 401)).toHaveLength(4);
      expect(guesses.filter((r) => r.status === 429)).toHaveLength(11);
      expect((await prisma.otpCode.findFirstOrThrow()).attempts).toBe(5);
    });

    it('accepts the right code on the fifth attempt and leaves no lock', async () => {
      await requestCode();
      for (let i = 0; i < 4; i++) await verify(wrongCode()).expect(401);
      await verify(sms.lastCode()).expect(200);
      expect((await prisma.otpCode.findFirstOrThrow()).lockedUntil).toBeNull();
    });
  });

  describe('sessions', () => {
    const login = async (): Promise<LoginBody> => {
      await requestCode();
      return (await verify(sms.lastCode()).expect(200)).body as LoginBody;
    };
    const refresh = (refreshToken: string) =>
      http().post('/api/v1/auth/refresh').send({ refreshToken });

    it('protects routes with the access token', async () => {
      const { accessToken, user } = await login();
      const res = await http()
        .get('/api/v1/test-whoami')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);
      expect(res.body).toEqual({ id: user.id, role: 'CUSTOMER' });
    });

    it('returns 401 without a token or with a bad one', async () => {
      const none = await http().get('/api/v1/test-whoami').expect(401);
      expect(problem(none).code).toBe('UNAUTHORIZED');
      await http()
        .get('/api/v1/test-whoami')
        .set('Authorization', 'Bearer not.a.jwt')
        .expect(401);
    });

    it('tells the client when the access token expired', async () => {
      const expired = jwt.sign(
        { sub: '00000000-0000-7000-8000-000000000000', role: 'CUSTOMER' },
        { expiresIn: -10 },
      );
      const res = await http()
        .get('/api/v1/test-whoami')
        .set('Authorization', `Bearer ${expired}`)
        .expect(401);
      expect(problem(res).code).toBe('AUTH_TOKEN_EXPIRED');
    });

    it('rotates the refresh token', async () => {
      const first = await login();
      const res = await refresh(first.refreshToken).expect(200);
      const second = res.body as LoginBody;
      expect(second.refreshToken).not.toBe(first.refreshToken);
      expect(second.accessToken).toBeTruthy();
      await refresh(second.refreshToken).expect(200);
    });

    it('revokes the whole session when an old refresh token is reused', async () => {
      const first = await login();
      const second = (await refresh(first.refreshToken)).body as LoginBody;

      const reuse = await refresh(first.refreshToken).expect(401);
      expect(problem(reuse).code).toBe('AUTH_INVALID_REFRESH_TOKEN');
      // The attacker's or the user's newer token is now dead too: log in again.
      await refresh(second.refreshToken).expect(401);
    });

    it('rejects an unknown or expired refresh token', async () => {
      await refresh('does-not-exist').expect(401);
      const { refreshToken } = await login();
      await prisma.refreshToken.updateMany({
        data: { expiresAt: new Date(Date.now() - 1000) },
      });
      await refresh(refreshToken).expect(401);
    });
  });

  describe('keeps nothing longer than needed (privacy policy)', () => {
    const DAY = 24 * 60 * 60_000;

    it("deletes every number's codes after a day, and keeps newer ones", async () => {
      await requestCode('0551111111').expect(204);
      await prisma.otpCode.updateMany({
        data: { createdAt: new Date(Date.now() - DAY - 1000) },
      });
      await requestCode('0552222222').expect(204);
      await requestCode('0553333333').expect(204);

      const phones = await prisma.otpCode.findMany({ select: { phone: true } });
      expect(phones.map((p) => p.phone).sort()).toEqual([
        '+966552222222',
        '+966553333333',
      ]);
    });

    it('deletes expired sessions at the next login, and only those', async () => {
      const login = async (phone: string) => {
        await requestCode(phone).expect(204);
        return (await verify(sms.lastCode(), phone).expect(200))
          .body as LoginBody;
      };
      await login('0551111111');
      await prisma.refreshToken.updateMany({
        data: { expiresAt: new Date(Date.now() - 1000) },
      });
      const active = await login('0552222222');
      await login('0553333333');

      expect(await prisma.refreshToken.count()).toBe(2);
      await http()
        .post('/api/v1/auth/refresh')
        .send({ refreshToken: active.refreshToken })
        .expect(200);
    });
  });
});
