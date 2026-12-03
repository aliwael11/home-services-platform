import request from 'supertest';
import type { ProblemDetails } from '../src/common/errors/problem-details.filter';
import {
  createTestApp,
  loginCustomer,
  LoginResult,
  resetDatabase,
  TestApp,
} from './helpers';

interface UserBody {
  id: string;
  phone: string;
  fullName: string | null;
  preferredLocale: string;
}

describe('US-02 profile and US-03 logout (e2e)', () => {
  let t: TestApp;
  let session: LoginResult;

  const http = () => request(t.app.getHttpServer());
  const auth = (req: request.Test, token = session.accessToken) =>
    req.set('Authorization', `Bearer ${token}`);
  const problem = (res: request.Response) => res.body as ProblemDetails;

  beforeAll(async () => {
    t = await createTestApp();
  });

  beforeEach(async () => {
    await resetDatabase(t.prisma);
    session = await loginCustomer(t);
  });

  afterAll(async () => {
    await t.app.close();
  });

  describe('GET /me', () => {
    it('returns the logged-in user, with no name after first login', async () => {
      const res = await auth(http().get('/api/v1/me')).expect(200);
      expect(res.body).toMatchObject({
        id: session.user.id,
        phone: '+966551234567',
        fullName: null,
        preferredLocale: 'ar',
      });
      expect(res.body).not.toHaveProperty('passwordHash');
    });

    it('requires a token', async () => {
      await http().get('/api/v1/me').expect(401);
    });
  });

  describe('PATCH /me', () => {
    it('sets the full name (trimmed) and keeps the language', async () => {
      const res = await auth(http().patch('/api/v1/me'))
        .send({ fullName: '  Ali Wael  ' })
        .expect(200);
      const body = res.body as UserBody;
      expect(body.fullName).toBe('Ali Wael');
      expect(body.preferredLocale).toBe('ar');
    });

    it('changes the preferred language', async () => {
      const res = await auth(http().patch('/api/v1/me'))
        .send({ preferredLocale: 'en' })
        .expect(200);
      expect((res.body as UserBody).preferredLocale).toBe('en');
      const me = await auth(http().get('/api/v1/me')).expect(200);
      expect((me.body as UserBody).preferredLocale).toBe('en');
    });

    it.each([
      [{ fullName: 'A' }, 'fullName'],
      [{ fullName: '   ' }, 'fullName'],
      [{ fullName: 'x'.repeat(101) }, 'fullName'],
      [{ preferredLocale: 'fr' }, 'preferredLocale'],
      [{ phone: '0559999999' }, 'phone'], // phone can't be changed here
      [{}, 'body'],
    ])('rejects %j', async (payload, field) => {
      const res = await auth(http().patch('/api/v1/me'))
        .send(payload)
        .expect(400);
      expect(problem(res).code).toBe('VALIDATION_FAILED');
      expect(problem(res).errors?.map((e) => e.field)).toContain(field);
    });
  });

  describe('POST /auth/logout', () => {
    const logout = (refreshToken = session.refreshToken) =>
      auth(http().post('/api/v1/auth/logout')).send({ refreshToken });

    it('revokes the session so the refresh token no longer works', async () => {
      await logout().expect(204);
      const res = await http()
        .post('/api/v1/auth/refresh')
        .send({ refreshToken: session.refreshToken })
        .expect(401);
      expect(problem(res).code).toBe('AUTH_INVALID_REFRESH_TOKEN');
    });

    it('also revokes tokens issued later in the same session', async () => {
      const rotated = await http()
        .post('/api/v1/auth/refresh')
        .send({ refreshToken: session.refreshToken })
        .expect(200);
      const { refreshToken } = rotated.body as LoginResult;
      await logout(refreshToken).expect(204);
      await http()
        .post('/api/v1/auth/refresh')
        .send({ refreshToken })
        .expect(401);
    });

    it('keeps other devices logged in', async () => {
      // Second device: new OTP for the same number after the cooldown.
      await t.prisma
        .$executeRaw`UPDATE otp_codes SET created_at = created_at - interval '2 minutes'`;
      const other = await loginCustomer(t);
      await logout().expect(204);
      await http()
        .post('/api/v1/auth/refresh')
        .send({ refreshToken: other.refreshToken })
        .expect(200);
    });

    it('is idempotent', async () => {
      await logout().expect(204);
      await logout().expect(204);
      await logout('unknown-token').expect(204);
    });

    it("can't log out another user's session", async () => {
      const otherUser = await loginCustomer(t, '0557777777');
      await logout(otherUser.refreshToken).expect(204);
      await http()
        .post('/api/v1/auth/refresh')
        .send({ refreshToken: otherUser.refreshToken })
        .expect(200);
    });

    it('requires an access token', async () => {
      await http()
        .post('/api/v1/auth/logout')
        .send({ refreshToken: session.refreshToken })
        .expect(401);
    });
  });
});
