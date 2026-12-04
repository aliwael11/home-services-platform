import { randomUUID } from 'node:crypto';
import request from 'supertest';
import type { ProblemDetails } from '../src/common/errors/problem-details.filter';
import type { Page } from '../src/common/pagination/page';
import type {
  OrderDetailResponse,
  OrderResponse,
} from '../src/orders/order.response';
import {
  createTestApp,
  loginCustomer,
  LoginResult,
  resetDatabase,
  TestApp,
} from './helpers';

/** 09:00 UTC = 12:00 in Riyadh. */
const NOW = new Date('2026-12-04T09:00:00Z');
const TOMORROW = '2026-12-05';

describe('US-09 / US-10 / US-11 my orders (e2e)', () => {
  let t: TestApp;
  let alice: LoginResult;
  let bob: LoginResult;
  let abhaId: string;
  let optionId: string;

  const http = () => request(t.app.getHttpServer());
  const problem = (res: request.Response) => res.body as ProblemDetails;
  const auth = (who: LoginResult) => `Bearer ${who.accessToken}`;

  const book = async (who: LoginResult, timeSlot = '10:00') => {
    const res = await http()
      .post('/api/v1/orders')
      .set('Authorization', auth(who))
      .set('Idempotency-Key', randomUUID())
      .send({
        serviceOptionId: optionId,
        address: { cityId: abhaId, district: 'Al Mansak' },
        scheduledDate: TOMORROW,
        timeSlot,
        paymentMethod: 'CASH',
      })
      .expect(201);
    return res.body as OrderResponse;
  };

  const list = (who: LoginResult, query = '') =>
    http().get(`/api/v1/orders${query}`).set('Authorization', auth(who));
  const get = (who: LoginResult, id: string) =>
    http().get(`/api/v1/orders/${id}`).set('Authorization', auth(who));
  const cancel = (who: LoginResult, id: string, body: object = {}) =>
    http()
      .post(`/api/v1/orders/${id}/cancel`)
      .set('Authorization', auth(who))
      .send(body);
  const statusOf = async (id: string) =>
    (await t.prisma.order.findUniqueOrThrow({ where: { id } })).status;

  beforeAll(async () => {
    t = await createTestApp([], { clock: () => NOW });
    await resetDatabase(t.prisma);
    abhaId = (
      await t.prisma.city.create({ data: { nameAr: 'أبها', nameEn: 'Abha' } })
    ).id;
    const service = await t.prisma.service.create({
      data: {
        category: 'CLEANING',
        slug: 'water-tank-cleaning',
        nameAr: 'تنظيف الخزانات',
        nameEn: 'Water tank cleaning',
        descriptionAr: 'وصف',
        descriptionEn: 'Description',
        options: {
          create: [
            { labelAr: 'علوي', labelEn: 'Rooftop', priceHalalas: 20000 },
          ],
        },
      },
      include: { options: true },
    });
    optionId = service.options[0].id;
    alice = await loginCustomer(t, '0551234567');
    bob = await loginCustomer(t, '0557654321');
  });

  beforeEach(async () => {
    await t.prisma.rating.deleteMany();
    await t.prisma.orderStatusHistory.deleteMany();
    await t.prisma.order.deleteMany();
  });

  afterAll(async () => {
    await t.app.close();
  });

  describe('GET /orders (US-09)', () => {
    it('is empty for a new customer', async () => {
      const res = await list(alice).expect(200);
      expect(res.body).toEqual({
        data: [],
        meta: { page: 1, pageSize: 20, totalItems: 0, totalPages: 0 },
      });
    });

    it("lists only the caller's orders, newest first", async () => {
      const first = await book(alice, '08:00');
      const second = await book(alice, '10:00');
      await book(bob);

      const res = await list(alice).expect(200);
      const page = res.body as Page<OrderResponse>;
      expect(page.data.map((o) => o.id)).toEqual([second.id, first.id]);
      expect(page.meta.totalItems).toBe(2);
      expect(page.data[0]).toMatchObject({
        status: 'NEW',
        scheduledDate: TOMORROW,
        timeSlot: '10:00',
        city: { name: { en: 'Abha' } },
        service: { serviceName: { en: 'Water tank cleaning' } },
      });
    });

    it('pages with page and pageSize', async () => {
      const older = await book(alice, '08:00');
      await book(alice, '10:00');

      const res = await list(alice, '?page=2&pageSize=1').expect(200);
      const page = res.body as Page<OrderResponse>;
      expect(page.data.map((o) => o.id)).toEqual([older.id]);
      expect(page.meta).toEqual({
        page: 2,
        pageSize: 1,
        totalItems: 2,
        totalPages: 2,
      });
    });

    it.each(['?pageSize=101', '?page=0', '?page=abc'])(
      'rejects %s with 400',
      async (query) => {
        const res = await list(alice, query).expect(400);
        expect(problem(res).code).toBe('VALIDATION_FAILED');
      },
    );

    it('needs a login', async () => {
      await http().get('/api/v1/orders').expect(401);
    });
  });

  describe('GET /orders/{id} (US-10)', () => {
    it('returns the order with its timeline', async () => {
      const order = await book(alice);
      const res = await get(alice, order.id).expect(200);
      const detail = res.body as OrderDetailResponse;
      expect(detail).toMatchObject({ id: order.id, status: 'NEW' });
      expect(detail.history).toEqual([
        {
          fromStatus: null,
          toStatus: 'NEW',
          reason: null,
          changedAt: expect.any(String) as string,
        },
      ]);
    });

    it("answers 404 for someone else's order, so ids cannot be probed", async () => {
      const bobs = await book(bob);
      const res = await get(alice, bobs.id).expect(404);
      expect(problem(res).code).toBe('NOT_FOUND');
    });

    it.each([randomUUID(), 'not-a-uuid'])('answers 404 for %s', async (id) => {
      await get(alice, id).expect(404);
    });
  });

  describe('POST /orders/{id}/cancel (US-11)', () => {
    it('cancels a NEW order and records who, when and why', async () => {
      const order = await book(alice);
      const res = await cancel(alice, order.id, {
        reason: '  Changed my plans ',
      }).expect(200);
      expect(res.body).toMatchObject({
        id: order.id,
        status: 'CANCELLED',
        cancellationReason: 'Changed my plans',
      });

      const detail = (await get(alice, order.id).expect(200))
        .body as OrderDetailResponse;
      expect(detail.history.map((h) => [h.fromStatus, h.toStatus])).toEqual([
        [null, 'NEW'],
        ['NEW', 'CANCELLED'],
      ]);
      expect(detail.history[1].reason).toBe('Changed my plans');
      const row = await t.prisma.orderStatusHistory.findFirstOrThrow({
        where: { orderId: order.id, toStatus: 'CANCELLED' },
      });
      expect(row.changedById).toBe(alice.user.id);
    });

    it('works without a body; a blank reason is stored as none', async () => {
      const a = await book(alice, '08:00');
      const b = await book(alice, '10:00');
      await http()
        .post(`/api/v1/orders/${a.id}/cancel`)
        .set('Authorization', auth(alice))
        .expect(200);
      const res = await cancel(alice, b.id, { reason: '   ' }).expect(200);
      expect((res.body as OrderResponse).cancellationReason).toBeNull();
    });

    it.each(['CONFIRMED', 'ON_THE_WAY', 'IN_PROGRESS', 'COMPLETED'] as const)(
      'refuses a %s order with 409 (BR-05)',
      async (status) => {
        const order = await book(alice);
        await t.prisma.order.update({
          where: { id: order.id },
          data: { status },
        });
        const res = await cancel(alice, order.id).expect(409);
        expect(problem(res)).toMatchObject({
          code: 'ORDER_INVALID_TRANSITION',
          detail: `Cannot move order from ${status} to CANCELLED.`,
        });
        expect(await statusOf(order.id)).toBe(status);
      },
    );

    it('refuses to cancel twice', async () => {
      const order = await book(alice);
      await cancel(alice, order.id).expect(200);
      const res = await cancel(alice, order.id).expect(409);
      expect(problem(res).code).toBe('ORDER_INVALID_TRANSITION');
    });

    it("cannot cancel someone else's order", async () => {
      const bobs = await book(bob);
      await cancel(alice, bobs.id).expect(404);
      expect(await statusOf(bobs.id)).toBe('NEW');
    });

    it('rejects a reason over 500 characters', async () => {
      const order = await book(alice);
      const res = await cancel(alice, order.id, {
        reason: 'x'.repeat(501),
      }).expect(400);
      expect(problem(res).errors).toEqual([
        expect.objectContaining({ field: 'reason', code: 'MAX_LENGTH' }),
      ]);
    });

    it('two cancels at once: one wins, one gets 409, one history row', async () => {
      const order = await book(alice);
      const results = await Promise.all([
        cancel(alice, order.id),
        cancel(alice, order.id),
      ]);
      expect(results.map((r) => r.status).sort()).toEqual([200, 409]);
      const cancelled = await t.prisma.orderStatusHistory.count({
        where: { orderId: order.id, toStatus: 'CANCELLED' },
      });
      expect(cancelled).toBe(1);
    });
  });
});
