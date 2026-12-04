import { randomUUID } from 'node:crypto';
import request from 'supertest';
import type { ProblemDetails } from '../src/common/errors/problem-details.filter';
import type { OrderStatus } from '../src/generated/prisma/enums';
import {
  createTestApp,
  loginAdmin,
  loginCustomer,
  LoginResult,
  resetDatabase,
  TestApp,
} from './helpers';

describe('US-20 status notifications (e2e)', () => {
  let t: TestApp;
  let admin: string;
  let sara: LoginResult;
  let omar: LoginResult;
  let abhaId: string;
  let optionId: string;
  let teamId: string;

  const http = () => request(t.app.getHttpServer());
  const problem = (res: request.Response) => res.body as ProblemDetails;
  const register = (
    body: object,
    who: LoginResult | string = sara,
  ): request.Test =>
    http()
      .post('/api/v1/me/devices')
      .set(
        'Authorization',
        `Bearer ${typeof who === 'string' ? who : who.accessToken}`,
      )
      .send(body);
  const adminPost = (path: string, body: object) =>
    http()
      .post(`/api/v1/admin/orders/${path}`)
      .set('Authorization', `Bearer ${admin}`)
      .send(body);
  const tokensOf = async (who: LoginResult) =>
    (
      await t.prisma.deviceToken.findMany({
        where: { userId: who.user.id },
        orderBy: { token: 'asc' },
      })
    ).map((d) => d.token);

  /** An order made straight in the database. */
  const order = async (
    status: OrderStatus = 'NEW',
    customer: LoginResult = sara,
  ) => {
    const o = await t.prisma.order.create({
      data: {
        customerId: customer.user.id,
        serviceOptionId: optionId,
        cityId: abhaId,
        teamId: status === 'NEW' ? null : teamId,
        status,
        quotedPriceHalalas: 20000,
        paymentMethod: 'CASH',
        scheduledDate: new Date('2026-12-05T00:00:00Z'),
        timeSlot: new Date('1970-01-01T10:00:00Z'),
        district: 'Al Mansak',
        idempotencyKey: randomUUID(),
        history: {
          create: { toStatus: 'NEW', changedById: customer.user.id },
        },
      },
    });
    return { id: o.id, number: `TM-${o.orderNumber}` };
  };

  /** The notifications sent so far, once the background sends have finished. */
  const sent = async () => {
    await t.notificationsSent();
    return t.push.sent;
  };

  beforeAll(async () => {
    t = await createTestApp();
  });

  beforeEach(async () => {
    await resetDatabase(t.prisma);
    t.push.reset();
    abhaId = (
      await t.prisma.city.create({ data: { nameAr: 'أبها', nameEn: 'Abha' } })
    ).id;
    optionId = (
      await t.prisma.service.create({
        data: {
          category: 'CLEANING',
          slug: 'tanks',
          nameAr: 'خزانات',
          nameEn: 'Tanks',
          descriptionAr: 'وصف',
          descriptionEn: 'Description',
          options: {
            create: [{ labelAr: 'خيار', labelEn: 'Option', priceHalalas: 1 }],
          },
        },
        include: { options: true },
      })
    ).options[0].id;
    teamId = (
      await t.prisma.team.create({
        data: { name: 'فريق التنظيف 1', category: 'CLEANING', cityId: abhaId },
      })
    ).id;
    sara = await loginCustomer(t, '0551234567');
    omar = await loginCustomer(t, '0557654321');
    admin = await loginAdmin(t);
  });

  afterAll(async () => {
    await t.app.close();
  });

  describe('logout removes this phone (POST /auth/logout with deviceToken)', () => {
    const logout = (who: LoginResult, body: object) =>
      http()
        .post('/api/v1/auth/logout')
        .set('Authorization', `Bearer ${who.accessToken}`)
        .send({ refreshToken: who.refreshToken, ...body });

    it('removes only the given token of the caller', async () => {
      await register({ token: 'phone', platform: 'IOS' }).expect(204);
      await register({ token: 'tablet', platform: 'IOS' }).expect(204);
      await logout(sara, { deviceToken: 'phone' }).expect(204);
      expect(await tokensOf(sara)).toEqual(['tablet']);
    });

    it("never removes someone else's token", async () => {
      await register({ token: 'omar-phone', platform: 'IOS' }, omar).expect(
        204,
      );
      await logout(sara, { deviceToken: 'omar-phone' }).expect(204);
      expect(await tokensOf(omar)).toEqual(['omar-phone']);
    });

    it('without deviceToken, devices stay (older app versions)', async () => {
      await register({ token: 'phone', platform: 'IOS' }).expect(204);
      await logout(sara, {}).expect(204);
      expect(await tokensOf(sara)).toEqual(['phone']);
    });

    it('a signed-out phone gets no more order pushes', async () => {
      await register({ token: 'phone', platform: 'IOS' }).expect(204);
      await logout(sara, { deviceToken: 'phone' }).expect(204);
      const o = await order('CONFIRMED');
      await adminPost(`${o.id}/status`, {
        status: 'ON_THE_WAY',
        version: 0,
      }).expect(200);
      expect(await sent()).toEqual([]);
    });

    it('rejects a token longer than the column (400)', async () => {
      const res = await logout(sara, { deviceToken: 'x'.repeat(513) }).expect(
        400,
      );
      expect(problem(res).errors?.map((e) => e.field)).toContain('deviceToken');
    });
  });

  describe('POST /me/devices', () => {
    it('registers a device (204); the same token again changes nothing', async () => {
      await register({ token: 'tok-1', platform: 'IOS' }).expect(204);
      await register({ token: 'tok-1', platform: 'IOS' }).expect(204);
      await register({ token: 'tok-2', platform: 'ANDROID' }).expect(204);
      expect(await tokensOf(sara)).toEqual(['tok-1', 'tok-2']);
    });

    it('a token registered by someone else moves to the new user', async () => {
      await register({ token: 'shared-phone', platform: 'IOS' }).expect(204);
      await register({ token: 'shared-phone', platform: 'IOS' }, omar).expect(
        204,
      );
      expect(await tokensOf(sara)).toEqual([]);
      expect(await tokensOf(omar)).toEqual(['shared-phone']);
    });

    it('refuses admins (403) and anonymous calls (401)', async () => {
      await register({ token: 'x', platform: 'IOS' }, admin).expect(403);
      await http()
        .post('/api/v1/me/devices')
        .send({ token: 'x', platform: 'IOS' })
        .expect(401);
    });

    it.each([
      [{ platform: 'IOS' }, 'token'],
      [{ token: '', platform: 'IOS' }, 'token'],
      [{ token: 'x'.repeat(513), platform: 'IOS' }, 'token'],
      [{ token: 'x' }, 'platform'],
      [{ token: 'x', platform: 'WEB' }, 'platform'],
      [{ token: 'x', platform: 'IOS', extra: 1 }, 'extra'],
    ])('rejects %j (400 on %s)', async (body, field) => {
      const res = await register(body).expect(400);
      expect(problem(res).errors?.map((e) => e.field)).toContain(field);
    });

    it('a 512-character token fits', async () => {
      await register({ token: 'x'.repeat(512), platform: 'ANDROID' }).expect(
        204,
      );
    });
  });

  describe('notifications on status changes', () => {
    beforeEach(async () => {
      await register({ token: 'sara-iphone', platform: 'IOS' }).expect(204);
      await register({ token: 'sara-ipad', platform: 'IOS' }).expect(204);
      await register({ token: 'omar-phone', platform: 'ANDROID' }, omar);
    });

    it('assigning a team confirms the order and tells the customer, in Arabic', async () => {
      const o = await order('NEW');
      await adminPost(`${o.id}/assign`, { teamId, version: 0 }).expect(200);

      expect(await sent()).toEqual([
        {
          // Both of Sara's devices, never Omar's.
          tokens: expect.arrayContaining([
            'sara-iphone',
            'sara-ipad',
          ]) as string[],
          message: {
            title: `التميز · ${o.number}`,
            body: 'تم تأكيد طلبك، وفريق التنظيف 1 سيصلك في الموعد.',
            data: { type: 'ORDER_STATUS', orderId: o.id, status: 'CONFIRMED' },
          },
        },
      ]);
      expect(t.push.sent[0].tokens).toHaveLength(2);
    });

    it('changing the team of a confirmed order is not news', async () => {
      const o = await order('CONFIRMED');
      await adminPost(`${o.id}/assign`, { teamId, version: 0 }).expect(200);
      expect(await sent()).toEqual([]);
    });

    it('each admin status change sends one notification, in English when chosen', async () => {
      await http()
        .patch('/api/v1/me')
        .set('Authorization', `Bearer ${sara.accessToken}`)
        .send({ preferredLocale: 'en' })
        .expect(200);
      const o = await order('CONFIRMED');
      await adminPost(`${o.id}/status`, {
        status: 'ON_THE_WAY',
        version: 0,
      }).expect(200);
      await adminPost(`${o.id}/status`, {
        status: 'IN_PROGRESS',
        version: 1,
      }).expect(200);
      await adminPost(`${o.id}/status`, {
        status: 'COMPLETED',
        version: 2,
      }).expect(200);

      expect((await sent()).map((s) => s.message.body)).toEqual([
        'The team is on the way.',
        'The team has started working on your order.',
        'Your order is complete. Tell us how it went!',
      ]);
      expect(t.push.sent[0].message.title).toBe(`AL TAMAYOZ · ${o.number}`);
    });

    it('an admin cancellation gives the reason', async () => {
      const o = await order('CONFIRMED');
      await adminPost(`${o.id}/status`, {
        status: 'CANCELLED',
        reason: 'العميل مسافر',
        version: 0,
      }).expect(200);
      expect((await sent())[0].message.body).toBe(
        'تم إلغاء طلبك. السبب: العميل مسافر',
      );
    });

    it("the customer's own cancellation sends nothing", async () => {
      const o = await order('NEW');
      await http()
        .post(`/api/v1/orders/${o.id}/cancel`)
        .set('Authorization', `Bearer ${sara.accessToken}`)
        .send({})
        .expect(200);
      expect(await sent()).toEqual([]);
    });

    it('a refused change sends nothing', async () => {
      const o = await order('CONFIRMED');
      await adminPost(`${o.id}/status`, {
        status: 'COMPLETED',
        version: 0,
      }).expect(409);
      await adminPost(`${o.id}/status`, {
        status: 'ON_THE_WAY',
        version: 5,
      }).expect(409);
      expect(await sent()).toEqual([]);
    });

    it('a customer without devices: nothing to send, the change still works', async () => {
      await t.prisma.deviceToken.deleteMany({
        where: { userId: sara.user.id },
      });
      const o = await order('CONFIRMED');
      await adminPost(`${o.id}/status`, {
        status: 'ON_THE_WAY',
        version: 0,
      }).expect(200);
      expect(await sent()).toEqual([]);
    });

    it('tokens the provider reports as gone are deleted', async () => {
      t.push.deadTokens.add('sara-ipad');
      const o = await order('CONFIRMED');
      await adminPost(`${o.id}/status`, {
        status: 'ON_THE_WAY',
        version: 0,
      }).expect(200);
      await sent();
      expect(await tokensOf(sara)).toEqual(['sara-iphone']);
    });

    it('a failing push provider never breaks the status change', async () => {
      t.push.failing = true;
      const o = await order('CONFIRMED');
      const res = await adminPost(`${o.id}/status`, {
        status: 'ON_THE_WAY',
        version: 0,
      }).expect(200);
      expect((res.body as { status: string }).status).toBe('ON_THE_WAY');
      await sent(); // the error is logged, not thrown
      expect(await tokensOf(sara)).toHaveLength(2);
    });
  });
});
