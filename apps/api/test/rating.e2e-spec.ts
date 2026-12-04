import { randomUUID } from 'node:crypto';
import request from 'supertest';
import type { ProblemDetails } from '../src/common/errors/problem-details.filter';
import type { OrderStatus } from '../src/generated/prisma/enums';
import type { AdminOrderDetailResponse } from '../src/orders/admin-order.response';
import type {
  OrderDetailResponse,
  OrderResponse,
  RatingResponse,
} from '../src/orders/order.response';
import type { TeamResponse } from '../src/teams/team.response';
import {
  createTestApp,
  loginAdmin,
  loginCustomer,
  LoginResult,
  resetDatabase,
  TestApp,
} from './helpers';

describe('US-21 rate a completed order (e2e)', () => {
  let t: TestApp;
  let admin: string;
  let sara: LoginResult;
  let omar: LoginResult;
  let abhaId: string;
  let optionId: string;
  let teamId: string;

  const http = () => request(t.app.getHttpServer());
  const problem = (res: request.Response) => res.body as ProblemDetails;
  const rate = (orderId: string, body: object, who: LoginResult = sara) =>
    http()
      .post(`/api/v1/orders/${orderId}/rating`)
      .set('Authorization', `Bearer ${who.accessToken}`)
      .send(body);
  const teams = async () =>
    (
      (
        await http()
          .get('/api/v1/admin/teams')
          .set('Authorization', `Bearer ${admin}`)
          .expect(200)
      ).body as { data: TeamResponse[] }
    ).data;

  /** An order made straight in the database, done by `teamId`. */
  const order = async (
    status: OrderStatus = 'COMPLETED',
    customer: LoginResult = sara,
  ) =>
    (
      await t.prisma.order.create({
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
    teamId = (
      await t.prisma.team.create({
        data: { name: 'فريق 1', category: 'CLEANING', cityId: abhaId },
      })
    ).id;
    sara = await loginCustomer(t, '0551234567');
    omar = await loginCustomer(t, '0557654321');
    admin = await loginAdmin(t);
  });

  afterAll(async () => {
    await t.app.close();
  });

  it('rates a completed order; the customer and the admin see it', async () => {
    const id = await order();
    const res = await rate(id, {
      stars: 4,
      comment: '  شغل ممتاز ',
    }).expect(201);
    const rating = res.body as RatingResponse;
    expect(rating).toEqual({
      stars: 4,
      comment: 'شغل ممتاز',
      createdAt: expect.any(String) as string,
    });

    const mine = await http()
      .get(`/api/v1/orders/${id}`)
      .set('Authorization', `Bearer ${sara.accessToken}`)
      .expect(200);
    expect((mine.body as OrderDetailResponse).rating).toEqual(rating);

    const list = await http()
      .get('/api/v1/orders')
      .set('Authorization', `Bearer ${sara.accessToken}`)
      .expect(200);
    expect((list.body as { data: OrderResponse[] }).data[0].rating).toEqual(
      rating,
    );

    const adminView = await http()
      .get(`/api/v1/admin/orders/${id}`)
      .set('Authorization', `Bearer ${admin}`)
      .expect(200);
    expect((adminView.body as AdminOrderDetailResponse).rating).toEqual(rating);
  });

  it('an order without a rating shows rating: null', async () => {
    const id = await order();
    const mine = await http()
      .get(`/api/v1/orders/${id}`)
      .set('Authorization', `Bearer ${sara.accessToken}`)
      .expect(200);
    expect((mine.body as OrderDetailResponse).rating).toBeNull();
  });

  it.each([{}, { comment: '   ' }])(
    'the comment is optional; %j saves null',
    async (extra) => {
      const id = await order();
      const res = await rate(id, { stars: 5, ...extra }).expect(201);
      expect((res.body as RatingResponse).comment).toBeNull();
    },
  );

  it('only once: a second rating gets 409 ORDER_ALREADY_RATED and changes nothing', async () => {
    const id = await order();
    await rate(id, { stars: 2 }).expect(201);
    const res = await rate(id, { stars: 5 }).expect(409);
    expect(problem(res).code).toBe('ORDER_ALREADY_RATED');
    expect(
      (await t.prisma.rating.findUniqueOrThrow({ where: { orderId: id } }))
        .stars,
    ).toBe(2);
  });

  it('two requests at once: exactly one is saved', async () => {
    const id = await order();
    const results = await Promise.all([
      rate(id, { stars: 3 }),
      rate(id, { stars: 5 }),
    ]);
    expect(results.map((r) => r.status).sort()).toEqual([201, 409]);
    expect(await t.prisma.rating.count({ where: { orderId: id } })).toBe(1);
  });

  it.each<OrderStatus>([
    'NEW',
    'CONFIRMED',
    'ON_THE_WAY',
    'IN_PROGRESS',
    'CANCELLED',
  ])('a %s order: 409 ORDER_NOT_COMPLETED', async (status) => {
    const id = await order(status);
    const res = await rate(id, { stars: 5 }).expect(409);
    expect(problem(res).code).toBe('ORDER_NOT_COMPLETED');
  });

  it("someone else's order, an unknown id or a bad id: 404", async () => {
    const id = await order('COMPLETED', omar);
    for (const orderId of [id, randomUUID(), 'not-a-uuid']) {
      const res = await rate(orderId, { stars: 5 }).expect(404);
      expect(problem(res).code).toBe('NOT_FOUND');
    }
    expect(await t.prisma.rating.count()).toBe(0);
  });

  it('refuses admins (403) and anonymous calls (401)', async () => {
    const id = await order();
    await http()
      .post(`/api/v1/orders/${id}/rating`)
      .set('Authorization', `Bearer ${admin}`)
      .send({ stars: 5 })
      .expect(403);
    await http()
      .post(`/api/v1/orders/${id}/rating`)
      .send({ stars: 5 })
      .expect(401);
  });

  it.each([
    [{}, 'stars'],
    [{ stars: 0 }, 'stars'],
    [{ stars: 6 }, 'stars'],
    [{ stars: 4.5 }, 'stars'],
    [{ stars: '5' }, 'stars'],
    [{ stars: 5, comment: 'x'.repeat(1001) }, 'comment'],
    [{ stars: 5, comment: 7 }, 'comment'],
    [{ stars: 5, extra: 1 }, 'extra'],
  ])('rejects %j (400 on %s)', async (body, field) => {
    const id = await order();
    const res = await rate(id, body).expect(400);
    expect(problem(res).code).toBe('VALIDATION_FAILED');
    expect(problem(res).errors?.map((e) => e.field)).toContain(field);
  });

  it('a 1000-character comment is accepted', async () => {
    const id = await order();
    await rate(id, { stars: 5, comment: 'x'.repeat(1000) }).expect(201);
  });

  it("the team's average rating and count on GET /admin/teams", async () => {
    let [team] = await teams();
    expect(team).toMatchObject({ averageRating: null, ratingCount: 0 });

    for (const stars of [5, 4, 4]) {
      await rate(await order(), { stars }).expect(201);
    }
    [team] = await teams();
    // (5 + 4 + 4) / 3 = 4.33 → one decimal
    expect(team).toMatchObject({
      averageRating: 4.3,
      ratingCount: 3,
      completedOrders: 3,
    });
  });
});
