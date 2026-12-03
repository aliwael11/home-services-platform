import { Controller, Get } from '@nestjs/common';
import request from 'supertest';
import { hashPassword } from '../src/auth/domain/password';
import { Roles } from '../src/auth/roles.decorator';
import type { ProblemDetails } from '../src/common/errors/problem-details.filter';
import {
  createTestApp,
  loginCustomer,
  resetDatabase,
  TestApp,
} from './helpers';

/** Test-only admin route, protected like every /admin/* route will be. */
@Roles('ADMIN')
@Controller('admin/test-ping')
class AdminPingController {
  @Get()
  ping(): { ok: true } {
    return { ok: true };
  }
}

const EMAIL = 'admin@altamayoz.test';
const PASSWORD = 'a-strong-admin-password';

interface AdminLoginBody {
  accessToken: string;
  refreshToken: string;
  user: { role: string; email: string };
}

describe('US-12 admin login (e2e)', () => {
  let t: TestApp;
  let passwordHash: string;

  const http = () => request(t.app.getHttpServer());
  const problem = (res: request.Response) => res.body as ProblemDetails;
  const login = (email = EMAIL, password = PASSWORD) =>
    http().post('/api/v1/admin/auth/login').send({ email, password });
  const ping = (token: string) =>
    http()
      .get('/api/v1/admin/test-ping')
      .set('Authorization', `Bearer ${token}`);

  beforeAll(async () => {
    t = await createTestApp([AdminPingController]);
    passwordHash = await hashPassword(PASSWORD);
  });

  beforeEach(async () => {
    await resetDatabase(t.prisma);
    await t.prisma.user.create({
      data: { role: 'ADMIN', email: EMAIL, passwordHash, fullName: 'Admin' },
    });
  });

  afterAll(async () => {
    await t.app.close();
  });

  it('logs in with valid credentials (email is case-insensitive)', async () => {
    const res = await login('  Admin@AlTamayoz.test ').expect(200);
    const body = res.body as AdminLoginBody;
    expect(body.user).toMatchObject({ role: 'ADMIN', email: EMAIL });
    expect(body.user).not.toHaveProperty('passwordHash');
    await ping(body.accessToken).expect(200, { ok: true });
  });

  it('gives the same generic error for a wrong password and an unknown email', async () => {
    const wrongPassword = await login(EMAIL, 'wrong-password').expect(401);
    const unknownEmail = await login('nobody@altamayoz.test').expect(401);
    for (const res of [wrongPassword, unknownEmail]) {
      expect(problem(res).code).toBe('AUTH_INVALID_CREDENTIALS');
      expect(problem(res).title).toBe('Invalid email or password');
    }
  });

  it('locks the account for 15 minutes after 5 failed attempts', async () => {
    for (let i = 0; i < 4; i++)
      await login(EMAIL, 'wrong-password').expect(401);
    const fifth = await login(EMAIL, 'wrong-password').expect(429);
    expect(problem(fifth).code).toBe('AUTH_ACCOUNT_LOCKED');
    expect(Number(fifth.headers['retry-after'])).toBe(15 * 60);

    // Locked even with the right password.
    await login().expect(429);

    // After the lock expires, the right password works and the counter is reset.
    await t.prisma.user.updateMany({
      data: { lockedUntil: new Date(Date.now() - 1000) },
    });
    await login().expect(200);
    const admin = await t.prisma.user.findFirstOrThrow({
      where: { email: EMAIL },
    });
    expect(admin.failedLoginAttempts).toBe(0);
    expect(admin.lockedUntil).toBeNull();
  });

  it('resets the failure counter after a successful login', async () => {
    for (let i = 0; i < 4; i++)
      await login(EMAIL, 'wrong-password').expect(401);
    await login().expect(200);
    for (let i = 0; i < 4; i++)
      await login(EMAIL, 'wrong-password').expect(401);
    await login().expect(200); // would be locked if the counter had not been reset
  });

  it('refuses a deactivated admin', async () => {
    await t.prisma.user.updateMany({ data: { isActive: false } });
    const res = await login().expect(403);
    expect(problem(res).code).toBe('AUTH_ACCOUNT_DISABLED');
  });

  it('validates the request', async () => {
    const res = await login('not-an-email', 'short').expect(400);
    expect(
      problem(res)
        .errors?.map((e) => e.field)
        .sort(),
    ).toEqual(['email', 'password']);
  });

  it('returns 403 when a customer token calls an admin endpoint', async () => {
    const customer = await loginCustomer(t);
    const res = await ping(customer.accessToken).expect(403);
    expect(problem(res).code).toBe('FORBIDDEN');
  });

  it('returns 401 (not 403) on admin endpoints without a token', async () => {
    await http().get('/api/v1/admin/test-ping').expect(401);
  });
});
