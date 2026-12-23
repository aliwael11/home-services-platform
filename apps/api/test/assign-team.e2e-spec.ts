import { randomUUID } from 'node:crypto';
import request from 'supertest';
import type { ProblemDetails } from '../src/common/errors/problem-details.filter';
import type { Page } from '../src/common/pagination/page';
import type { OrderStatus } from '../src/generated/prisma/enums';
import type {
  AdminOrderDetailResponse,
  AdminOrderResponse,
} from '../src/orders/admin-order.response';
import type { OrderDetailResponse } from '../src/orders/order.response';
import {
  createTestApp,
  loginAdmin,
  loginCustomer,
  LoginResult,
  resetDatabase,
  TestApp,
} from './helpers';

describe('US-14 assign a team (e2e)', () => {
  let t: TestApp;
  let admin: string;
  let sara: LoginResult;
  let abhaId: string;
  let cleaningOptionId: string;
  let cleaningTeam: string;
  let otherCleaningTeam: string;
  let pestTeam: string;
  let pausedTeam: string;

  const http = () => request(t.app.getHttpServer());
  const problem = (res: request.Response) => res.body as ProblemDetails;
  const assign = (orderId: string, body: object, token = admin) =>
    http()
      .post(`/api/v1/admin/orders/${orderId}/assign`)
      .set('Authorization', `Bearer ${token}`)
      .send(body);
  const adminGet = (orderId: string) =>
    http()
      .get(`/api/v1/admin/orders/${orderId}`)
      .set('Authorization', `Bearer ${admin}`);

  const order = async (status: OrderStatus = 'NEW') =>
    (
      await t.prisma.order.create({
        data: {
          customerId: sara.user.id,
          serviceOptionId: cleaningOptionId,
          cityId: abhaId,
          status,
          quotedPriceHalalas: 20000,
          paymentMethod: 'CASH',
          scheduledDate: new Date('2026-12-05T00:00:00Z'),
          timeSlot: new Date('1970-01-01T10:00:00Z'),
          district: 'Al Mansak',
          idempotencyKey: randomUUID(),
          history: {
            create: { toStatus: 'NEW', changedById: sara.user.id },
          },
        },
      })
    ).id;

  const team = async (
    name: string,
    category: 'CLEANING' | 'PEST_CONTROL',
    isActive = true,
  ) =>
    (
      await t.prisma.team.create({
        data: { name, category, cityId: abhaId, isActive },
      })
    ).id;

  beforeAll(async () => {
    t = await createTestApp();
  });

  beforeEach(async () => {
    await resetDatabase(t.prisma);
    abhaId = (
      await t.prisma.city.create({ data: { nameAr: 'أبها', nameEn: 'Abha' } })
    ).id;
    cleaningOptionId = (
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
    cleaningTeam = await team('Cleaning 1', 'CLEANING');
    otherCleaningTeam = await team('Cleaning 2', 'CLEANING');
    pestTeam = await team('Pest 1', 'PEST_CONTROL');
    pausedTeam = await team('Cleaning paused', 'CLEANING', false);
    sara = await loginCustomer(t, '0551234567');
    admin = await loginAdmin(t);
  });

  afterAll(async () => {
    await t.app.close();
  });

  it('refuses customers (403) and anonymous calls (401)', async () => {
    const id = await order();
    await assign(
      id,
      { teamId: cleaningTeam, version: 0 },
      sara.accessToken,
    ).expect(403);
    await http()
      .post(`/api/v1/admin/orders/${id}/assign`)
      .send({ teamId: cleaningTeam, version: 0 })
      .expect(401);
  });

  it('confirms a NEW order, records who did it, and shows the team everywhere', async () => {
    const id = await order();
    const res = await assign(id, { teamId: cleaningTeam, version: 0 }).expect(
      200,
    );
    const detail = res.body as AdminOrderDetailResponse;
    expect(detail).toMatchObject({
      status: 'CONFIRMED',
      team: { id: cleaningTeam, name: 'Cleaning 1' },
      version: 1,
      allowedTransitions: ['ON_THE_WAY', 'CANCELLED'],
    });
    expect(
      detail.history.map((h) => [h.fromStatus, h.toStatus, h.changedBy.role]),
    ).toEqual([
      [null, 'NEW', 'CUSTOMER'],
      ['NEW', 'CONFIRMED', 'ADMIN'],
    ]);

    // The customer sees the team on the order.
    const mine = await http()
      .get(`/api/v1/orders/${id}`)
      .set('Authorization', `Bearer ${sara.accessToken}`)
      .expect(200);
    expect((mine.body as OrderDetailResponse).team).toEqual({
      id: cleaningTeam,
      name: 'Cleaning 1',
      phone: null,
      averageRating: null,
      ratingCount: 0,
    });
    // And the customer can no longer cancel (BR-05).
    await http()
      .post(`/api/v1/orders/${id}/cancel`)
      .set('Authorization', `Bearer ${sara.accessToken}`)
      .send({})
      .expect(409);
  });

  describe('team card for the customer (US-29)', () => {
    const PHONE = '+966500000101';
    const mine = async (id: string) =>
      (
        await http()
          .get(`/api/v1/orders/${id}`)
          .set('Authorization', `Bearer ${sara.accessToken}`)
          .expect(200)
      ).body as OrderDetailResponse;
    const assigned = async (status: OrderStatus) => {
      const id = await order(status);
      await t.prisma.order.update({
        where: { id },
        data: { teamId: cleaningTeam },
      });
      return id;
    };

    beforeEach(async () => {
      await t.prisma.team.update({
        where: { id: cleaningTeam },
        data: { phone: PHONE },
      });
    });

    it.each(['CONFIRMED', 'ON_THE_WAY', 'IN_PROGRESS'] as const)(
      'gives the number while the order is %s',
      async (status) => {
        expect((await mine(await assigned(status))).team?.phone).toBe(PHONE);
      },
    );

    it.each(['COMPLETED', 'CANCELLED'] as const)(
      'hides the number once the order is %s',
      async (status) => {
        const { team } = await mine(await assigned(status));
        expect(team).toMatchObject({ name: 'Cleaning 1', phone: null });
      },
    );

    it('never puts the number in the list', async () => {
      await assigned('CONFIRMED');
      const res = await http()
        .get('/api/v1/orders')
        .set('Authorization', `Bearer ${sara.accessToken}`)
        .expect(200);
      expect(res.text).toContain('Cleaning 1');
      expect(res.text).not.toContain(PHONE);
    });

    it("shows the average of the team's ratings", async () => {
      for (const stars of [5, 4, 4]) {
        await t.prisma.rating.create({
          data: { orderId: await assigned('COMPLETED'), stars },
        });
      }
      expect((await mine(await assigned('CONFIRMED'))).team).toMatchObject({
        averageRating: 4.3,
        ratingCount: 3,
      });
    });
  });

  it('re-assigns a CONFIRMED order without a new status step', async () => {
    const id = await order();
    await assign(id, { teamId: cleaningTeam, version: 0 }).expect(200);
    const res = await assign(id, {
      teamId: otherCleaningTeam,
      version: 1,
    }).expect(200);
    const detail = res.body as AdminOrderDetailResponse;
    expect(detail).toMatchObject({
      status: 'CONFIRMED',
      team: { name: 'Cleaning 2' },
      version: 2,
    });
    expect(detail.history).toHaveLength(2);
  });

  it('filters the admin list by team', async () => {
    const a = await order();
    const b = await order();
    await order();
    await assign(a, { teamId: cleaningTeam, version: 0 }).expect(200);
    await assign(b, { teamId: otherCleaningTeam, version: 0 }).expect(200);

    const res = await http()
      .get(`/api/v1/admin/orders?teamId=${cleaningTeam}`)
      .set('Authorization', `Bearer ${admin}`)
      .expect(200);
    const page = res.body as Page<AdminOrderResponse>;
    expect(page.data.map((o) => o.id)).toEqual([a]);
    expect(page.data[0].team).toEqual({ id: cleaningTeam, name: 'Cleaning 1' });
  });

  describe('refusals', () => {
    it('a team of another category: 422 TEAM_CATEGORY_MISMATCH (BR-04)', async () => {
      const id = await order();
      const res = await assign(id, { teamId: pestTeam, version: 0 }).expect(
        422,
      );
      expect(problem(res).code).toBe('TEAM_CATEGORY_MISMATCH');
      expect((await adminGet(id).expect(200)).body).toMatchObject({
        status: 'NEW',
        team: null,
        version: 0,
      });
    });

    it.each([
      ['a paused team', () => pausedTeam],
      ['an unknown team', () => randomUUID()],
    ])('%s: 422 TEAM_UNAVAILABLE', async (_, teamId) => {
      const id = await order();
      const res = await assign(id, { teamId: teamId(), version: 0 }).expect(
        422,
      );
      expect(problem(res).code).toBe('TEAM_UNAVAILABLE');
    });

    it('a stale version: 409 ORDER_VERSION_CONFLICT, nothing changes', async () => {
      const id = await order();
      await assign(id, { teamId: cleaningTeam, version: 0 }).expect(200);
      // A second admin still has version 0 on screen.
      const res = await assign(id, {
        teamId: otherCleaningTeam,
        version: 0,
      }).expect(409);
      expect(problem(res).code).toBe('ORDER_VERSION_CONFLICT');
      expect((await adminGet(id).expect(200)).body).toMatchObject({
        team: { name: 'Cleaning 1' },
        version: 1,
      });
    });

    it('two admins at once: exactly one wins', async () => {
      const id = await order();
      const results = await Promise.all([
        assign(id, { teamId: cleaningTeam, version: 0 }),
        assign(id, { teamId: otherCleaningTeam, version: 0 }),
      ]);
      expect(results.map((r) => r.status).sort()).toEqual([200, 409]);
      const detail = (await adminGet(id).expect(200))
        .body as AdminOrderDetailResponse;
      expect(detail.version).toBe(1);
      expect(
        detail.history.filter((h) => h.toStatus === 'CONFIRMED'),
      ).toHaveLength(1);
    });

    it.each<OrderStatus>([
      'ON_THE_WAY',
      'IN_PROGRESS',
      'COMPLETED',
      'CANCELLED',
    ])('an order that is %s: 409 ORDER_INVALID_TRANSITION', async (status) => {
      const id = await order(status);
      const res = await assign(id, { teamId: cleaningTeam, version: 0 }).expect(
        409,
      );
      expect(problem(res).code).toBe('ORDER_INVALID_TRANSITION');
    });

    it.each([randomUUID(), 'not-a-uuid'])('order %s: 404', async (id) => {
      await assign(id, { teamId: cleaningTeam, version: 0 }).expect(404);
    });

    it.each([
      [{ version: 0 }, 'teamId'],
      [{ teamId: 'x', version: 0 }, 'teamId'],
      [{ teamId: randomUUID() }, 'version'],
      [{ teamId: randomUUID(), version: -1 }, 'version'],
      [{ teamId: randomUUID(), version: '0' }, 'version'],
    ])('body %j: 400 on %s', async (body, field) => {
      const id = await order();
      const res = await assign(id, body).expect(400);
      expect(problem(res).errors?.map((e) => e.field)).toContain(field);
    });
  });
});
