import { randomUUID } from 'node:crypto';
import request from 'supertest';
import type { ProblemDetails } from '../src/common/errors/problem-details.filter';
import type { OrderStatus } from '../src/generated/prisma/enums';
import type { AdminOrderDetailResponse } from '../src/orders/admin-order.response';
import type { OrderDetailResponse } from '../src/orders/order.response';
import {
  createTestApp,
  loginAdmin,
  loginCustomer,
  LoginResult,
  resetDatabase,
  TestApp,
} from './helpers';

describe('US-15 update order status and final price (e2e)', () => {
  let t: TestApp;
  let admin: string;
  let sara: LoginResult;
  let abhaId: string;
  let optionId: string;

  const http = () => request(t.app.getHttpServer());
  const problem = (res: request.Response) => res.body as ProblemDetails;
  const detail = (res: request.Response) =>
    res.body as AdminOrderDetailResponse;
  const move = (orderId: string, body: object, token = admin) =>
    http()
      .post(`/api/v1/admin/orders/${orderId}/status`)
      .set('Authorization', `Bearer ${token}`)
      .send(body);
  const price = (orderId: string, body: object, token = admin) =>
    http()
      .patch(`/api/v1/admin/orders/${orderId}/price`)
      .set('Authorization', `Bearer ${token}`)
      .send(body);
  const adminGet = (orderId: string) =>
    http()
      .get(`/api/v1/admin/orders/${orderId}`)
      .set('Authorization', `Bearer ${admin}`);

  /** An order made straight in the database. `quoted: null` = priced after inspection (BR-07). */
  const order = async (
    status: OrderStatus = 'CONFIRMED',
    quoted: number | null = 20000,
    version = 0,
  ) =>
    (
      await t.prisma.order.create({
        data: {
          customerId: sara.user.id,
          serviceOptionId: optionId,
          cityId: abhaId,
          status,
          version,
          quotedPriceHalalas: quoted,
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

  beforeAll(async () => {
    t = await createTestApp();
  });

  beforeEach(async () => {
    await resetDatabase(t.prisma);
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
    sara = await loginCustomer(t, '0551234567');
    admin = await loginAdmin(t);
  });

  afterAll(async () => {
    await t.app.close();
  });

  it('refuses customers (403) and anonymous calls (401) on both routes', async () => {
    const id = await order();
    await move(
      id,
      { status: 'ON_THE_WAY', version: 0 },
      sara.accessToken,
    ).expect(403);
    await price(id, { amount: 100, version: 0 }, sara.accessToken).expect(403);
    await http()
      .post(`/api/v1/admin/orders/${id}/status`)
      .send({ status: 'ON_THE_WAY', version: 0 })
      .expect(401);
    await http()
      .patch(`/api/v1/admin/orders/${id}/price`)
      .send({ amount: 100, version: 0 })
      .expect(401);
  });

  describe('POST /admin/orders/{id}/status', () => {
    it('walks CONFIRMED → ON_THE_WAY → IN_PROGRESS → COMPLETED, one history row each', async () => {
      const id = await order();
      let res = await move(id, { status: 'ON_THE_WAY', version: 0 }).expect(
        200,
      );
      expect(detail(res)).toMatchObject({
        status: 'ON_THE_WAY',
        version: 1,
        allowedTransitions: ['IN_PROGRESS'],
      });
      res = await move(id, { status: 'IN_PROGRESS', version: 1 }).expect(200);
      expect(detail(res).paymentStatus).toBe('UNPAID');
      res = await move(id, { status: 'COMPLETED', version: 2 }).expect(200);
      expect(detail(res)).toMatchObject({
        status: 'COMPLETED',
        version: 3,
        allowedTransitions: [],
        paymentStatus: 'PAID', // cash collected on completion
      });
      expect(
        detail(res).history.map((h) => [
          h.fromStatus,
          h.toStatus,
          h.changedBy.role,
        ]),
      ).toEqual([
        [null, 'NEW', 'CUSTOMER'],
        ['CONFIRMED', 'ON_THE_WAY', 'ADMIN'],
        ['ON_THE_WAY', 'IN_PROGRESS', 'ADMIN'],
        ['IN_PROGRESS', 'COMPLETED', 'ADMIN'],
      ]);

      // The customer's tracking shows the new status.
      const mine = await http()
        .get(`/api/v1/orders/${id}`)
        .set('Authorization', `Bearer ${sara.accessToken}`)
        .expect(200);
      expect((mine.body as OrderDetailResponse).status).toBe('COMPLETED');
    });

    it.each<OrderStatus>(['NEW', 'CONFIRMED'])(
      'cancels a %s order with its reason (BR-05)',
      async (status) => {
        const id = await order(status);
        const res = await move(id, {
          status: 'CANCELLED',
          reason: '  العميل مسافر ',
          version: 0,
        }).expect(200);
        expect(detail(res)).toMatchObject({
          status: 'CANCELLED',
          cancellationReason: 'العميل مسافر',
        });
        expect(detail(res).history.at(-1)).toMatchObject({
          fromStatus: status,
          toStatus: 'CANCELLED',
          reason: 'العميل مسافر',
          changedBy: { role: 'ADMIN' },
        });
      },
    );

    it.each([{}, { reason: '   ' }])(
      'cancelling needs a reason: 400 for %j',
      async (extra) => {
        const id = await order();
        const res = await move(id, {
          status: 'CANCELLED',
          version: 0,
          ...extra,
        }).expect(400);
        expect(problem(res).code).toBe('VALIDATION_FAILED');
        expect(problem(res).errors?.map((e) => e.field)).toEqual(['reason']);
      },
    );

    it.each<[OrderStatus, string]>([
      ['NEW', 'ON_THE_WAY'], // must be confirmed (assigned) first
      ['CONFIRMED', 'IN_PROGRESS'], // no skipping
      ['CONFIRMED', 'COMPLETED'],
      ['ON_THE_WAY', 'CANCELLED'], // too late to cancel
      ['IN_PROGRESS', 'ON_THE_WAY'], // no going back
      ['COMPLETED', 'CANCELLED'],
      ['CANCELLED', 'ON_THE_WAY'],
    ])(
      '%s → %s: 409 ORDER_INVALID_TRANSITION, nothing changes',
      async (from, to) => {
        const id = await order(from);
        const res = await move(id, {
          status: to,
          reason: 'x',
          version: 0,
        }).expect(409);
        expect(problem(res).code).toBe('ORDER_INVALID_TRANSITION');
        expect(detail(await adminGet(id).expect(200)).status).toBe(from);
      },
    );

    it('a stale version: 409 ORDER_VERSION_CONFLICT', async () => {
      const id = await order('CONFIRMED', 20000, 3);
      const res = await move(id, { status: 'ON_THE_WAY', version: 2 }).expect(
        409,
      );
      expect(problem(res).code).toBe('ORDER_VERSION_CONFLICT');
    });

    it('two admins at once: exactly one wins', async () => {
      const id = await order();
      const results = await Promise.all([
        move(id, { status: 'ON_THE_WAY', version: 0 }),
        move(id, { status: 'CANCELLED', reason: 'Duplicate', version: 0 }),
      ]);
      expect(results.map((r) => r.status).sort()).toEqual([200, 409]);
      const d = detail(await adminGet(id).expect(200));
      expect(d.version).toBe(1);
      expect(d.history).toHaveLength(2);
    });

    it.each([
      [{ status: 'CONFIRMED', version: 0 }, 'status'], // only through assign
      [{ status: 'NEW', version: 0 }, 'status'],
      [{ status: 'DONE', version: 0 }, 'status'],
      [{ status: 'ON_THE_WAY' }, 'version'],
      [{ status: 'ON_THE_WAY', version: -1 }, 'version'],
      [{ status: 'CANCELLED', reason: 'x'.repeat(501), version: 0 }, 'reason'],
      [{ status: 'ON_THE_WAY', version: 0, extra: 1 }, 'extra'],
    ])('rejects %j (400 on %s)', async (body, field) => {
      const id = await order();
      const res = await move(id, body).expect(400);
      expect(problem(res).errors?.map((e) => e.field)).toContain(field);
    });

    it.each([randomUUID(), 'not-a-uuid'])('404 for %s', async (id) => {
      const res = await move(id, { status: 'ON_THE_WAY', version: 0 }).expect(
        404,
      );
      expect(problem(res).code).toBe('NOT_FOUND');
    });
  });

  describe('BR-07 final price', () => {
    it('an inspection-priced order cannot be completed until its price is set', async () => {
      const id = await order('IN_PROGRESS', null);
      const refused = await move(id, {
        status: 'COMPLETED',
        version: 0,
      }).expect(422);
      expect(problem(refused).code).toBe('ORDER_PRICE_REQUIRED');

      const priced = await price(id, { amount: 35000, version: 0 }).expect(200);
      expect(detail(priced)).toMatchObject({
        quotedPrice: null,
        finalPrice: { amount: 35000, currency: 'SAR' },
        version: 1,
      });
      // Setting a price is not a status change.
      expect(detail(priced).history).toHaveLength(1);

      await move(id, { status: 'COMPLETED', version: 1 }).expect(200);
      // The customer sees the final price.
      const mine = await http()
        .get(`/api/v1/orders/${id}`)
        .set('Authorization', `Bearer ${sara.accessToken}`)
        .expect(200);
      expect((mine.body as OrderDetailResponse).finalPrice).toEqual({
        amount: 35000,
        currency: 'SAR',
      });
    });

    it('an order with a quoted price completes without a final price', async () => {
      const id = await order('IN_PROGRESS', 20000);
      await move(id, { status: 'COMPLETED', version: 0 }).expect(200);
    });

    it('can correct the price while the order is open', async () => {
      const id = await order('NEW', null);
      await price(id, { amount: 30000, version: 0 }).expect(200);
      const res = await price(id, { amount: 0, version: 1 }).expect(200);
      expect(detail(res).finalPrice).toEqual({ amount: 0, currency: 'SAR' });
    });

    it.each<OrderStatus>(['COMPLETED', 'CANCELLED'])(
      'a %s order is closed: 409 ORDER_CLOSED',
      async (status) => {
        const id = await order(status, null);
        const res = await price(id, { amount: 100, version: 0 }).expect(409);
        expect(problem(res).code).toBe('ORDER_CLOSED');
      },
    );

    it('a stale version: 409 ORDER_VERSION_CONFLICT', async () => {
      const id = await order('CONFIRMED', null, 2);
      const res = await price(id, { amount: 100, version: 1 }).expect(409);
      expect(problem(res).code).toBe('ORDER_VERSION_CONFLICT');
      expect(detail(await adminGet(id).expect(200)).finalPrice).toBeNull();
    });

    it.each([
      [{ version: 0 }, 'amount'],
      [{ amount: -1, version: 0 }, 'amount'],
      [{ amount: 12.5, version: 0 }, 'amount'],
      [{ amount: '100', version: 0 }, 'amount'],
      [{ amount: 10_000_001, version: 0 }, 'amount'],
      [{ amount: 100 }, 'version'],
    ])('rejects %j (400 on %s)', async (body, field) => {
      const id = await order('CONFIRMED', null);
      const res = await price(id, body).expect(400);
      expect(problem(res).errors?.map((e) => e.field)).toContain(field);
    });

    it.each([randomUUID(), 'not-a-uuid'])('404 for %s', async (id) => {
      await price(id, { amount: 100, version: 0 }).expect(404);
    });
  });
});
