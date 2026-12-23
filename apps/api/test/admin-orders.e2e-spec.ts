import { randomUUID } from 'node:crypto';
import request from 'supertest';
import type { ProblemDetails } from '../src/common/errors/problem-details.filter';
import type { Page } from '../src/common/pagination/page';
import type {
  AdminOrderDetailResponse,
  AdminOrderResponse,
} from '../src/orders/admin-order.response';
import type { OrderStatus } from '../src/generated/prisma/enums';
import {
  createTestApp,
  loginAdmin,
  loginCustomer,
  LoginResult,
  resetDatabase,
  TestApp,
} from './helpers';

describe('US-13 / US-16 admin orders (e2e)', () => {
  let t: TestApp;
  let admin: string;
  let sara: LoginResult;
  let omar: LoginResult;
  let abhaId: string;
  let khamisId: string;
  let tankOptionId: string;
  let pestOptionId: string;
  /** TM-number → id, for the orders made in beforeAll. */
  const ids = new Map<string, string>();

  const http = () => request(t.app.getHttpServer());
  const problem = (res: request.Response) => res.body as ProblemDetails;
  const list = (query = '', token = admin) =>
    http()
      .get(`/api/v1/admin/orders${query}`)
      .set('Authorization', `Bearer ${token}`);
  const get = (id: string, token = admin) =>
    http()
      .get(`/api/v1/admin/orders/${id}`)
      .set('Authorization', `Bearer ${token}`);
  const numbers = (res: request.Response) =>
    (res.body as Page<AdminOrderResponse>).data.map((o) => o.orderNumber);

  /** An order made straight in the database, so dates and times are exact. */
  const order = async (o: {
    customer: LoginResult;
    optionId: string;
    cityId: string;
    date: string;
    created: string;
    status?: OrderStatus;
  }) => {
    const created = await t.prisma.order.create({
      data: {
        customerId: o.customer.user.id,
        serviceOptionId: o.optionId,
        cityId: o.cityId,
        status: o.status ?? 'NEW',
        quotedPriceHalalas: 20000,
        paymentMethod: 'CASH',
        scheduledDate: new Date(`${o.date}T00:00:00Z`),
        timeSlot: new Date('1970-01-01T10:00:00Z'),
        district: 'Al Mansak',
        idempotencyKey: randomUUID(),
        createdAt: new Date(o.created),
        history: {
          create: { toStatus: 'NEW', changedById: o.customer.user.id },
        },
      },
    });
    ids.set(`TM-${created.orderNumber}`, created.id);
    return `TM-${created.orderNumber}`;
  };

  let first: string; // Sara, Abha, cleaning, 12-05, NEW
  let second: string; // Omar, Khamis, pest, 12-07, COMPLETED
  let third: string; // Sara, Khamis, cleaning, 12-06, CANCELLED

  beforeAll(async () => {
    t = await createTestApp();
    await resetDatabase(t.prisma);
    abhaId = (
      await t.prisma.city.create({ data: { nameAr: 'أبها', nameEn: 'Abha' } })
    ).id;
    khamisId = (
      await t.prisma.city.create({
        data: { nameAr: 'خميس مشيط', nameEn: 'Khamis Mushait' },
      })
    ).id;
    const service = (category: 'CLEANING' | 'PEST_CONTROL', slug: string) =>
      t.prisma.service.create({
        data: {
          category,
          slug,
          nameAr: slug,
          nameEn: slug,
          descriptionAr: 'وصف',
          descriptionEn: 'Description',
          options: {
            create: [{ labelAr: 'خيار', labelEn: 'Option', priceHalalas: 1 }],
          },
        },
        include: { options: true },
      });
    tankOptionId = (await service('CLEANING', 'tanks')).options[0].id;
    pestOptionId = (await service('PEST_CONTROL', 'pests')).options[0].id;

    sara = await loginCustomer(t, '0551234567');
    await t.prisma.user.update({
      where: { id: sara.user.id },
      data: { fullName: 'Sara' },
    });
    omar = await loginCustomer(t, '0559876543');
    admin = await loginAdmin(t);

    first = await order({
      customer: sara,
      optionId: tankOptionId,
      cityId: abhaId,
      date: '2026-12-05',
      created: '2026-12-01T08:00:00Z',
    });
    second = await order({
      customer: omar,
      optionId: pestOptionId,
      cityId: khamisId,
      date: '2026-12-07',
      created: '2026-12-02T08:00:00Z',
      status: 'COMPLETED',
    });
    third = await order({
      customer: sara,
      optionId: tankOptionId,
      cityId: khamisId,
      date: '2026-12-06',
      created: '2026-12-03T08:00:00Z',
    });
    // Sara cancels her third order through the API, so history has a real actor.
    await http()
      .post(`/api/v1/orders/${ids.get(third)}/cancel`)
      .set('Authorization', `Bearer ${sara.accessToken}`)
      .send({ reason: 'Travelling' })
      .expect(200);
  });

  afterAll(async () => {
    await t.app.close();
  });

  describe('access', () => {
    it('needs a login', async () => {
      await http().get('/api/v1/admin/orders').expect(401);
    });

    it('refuses customers with 403, on the list and the details', async () => {
      await list('', sara.accessToken).expect(403);
      await get(ids.get(first)!, sara.accessToken).expect(403);
    });
  });

  describe('GET /admin/orders (US-13)', () => {
    it('lists every customer’s orders, newest first, with the customer', async () => {
      const res = await list().expect(200);
      expect(numbers(res)).toEqual([third, second, first]);
      const page = res.body as Page<AdminOrderResponse>;
      expect(page.meta).toEqual({
        page: 1,
        pageSize: 20,
        totalItems: 3,
        totalPages: 1,
      });
      expect(page.data[2]).toMatchObject({
        status: 'NEW',
        customer: { fullName: 'Sara', phone: '+966551234567' },
        version: 0,
        city: { name: { en: 'Abha' } },
        paymentMethod: 'CASH',
      });
    });

    it.each([
      ['?status=NEW', () => [first]],
      ['?status=CANCELLED', () => [third]],
      [() => `?cityId=${khamisId}`, () => [third, second]],
      ['?category=PEST_CONTROL', () => [second]],
      ['?dateFrom=2026-12-06', () => [third, second]],
      ['?dateTo=2026-12-06', () => [third, first]],
      ['?dateFrom=2026-12-06&dateTo=2026-12-06', () => [third]],
      [() => `?cityId=${khamisId}&category=CLEANING`, () => [third]],
    ])('filters %s', async (query, expected) => {
      const q = typeof query === 'function' ? query() : query;
      expect(numbers(await list(q).expect(200))).toEqual(expected());
    });

    it('sorts by service date', async () => {
      const res = await list('?sort=scheduledDate').expect(200);
      expect(numbers(res)).toEqual([first, third, second]);
    });

    it('searches by order number or phone', async () => {
      expect(numbers(await list(`?q=${second}`).expect(200))).toEqual([second]);
      expect(
        numbers(await list(`?q=${second.toLowerCase().replace('-', '')}`)),
      ).toEqual([second]);
      expect(numbers(await list('?q=0559876543').expect(200))).toEqual([
        second,
      ]);
      expect(numbers(await list('?q=%2B966551234567').expect(200))).toEqual([
        third,
        first,
      ]);
      // Part of a phone number.
      expect(numbers(await list('?q=98765').expect(200))).toEqual([second]);
      // An Arabic keyboard.
      const arabic = encodeURIComponent('٩٨٧٦٥');
      expect(numbers(await list(`?q=${arabic}`).expect(200))).toEqual([second]);
      // Names are not searched (US-13: number or phone).
      expect(numbers(await list('?q=Sara').expect(200))).toEqual([]);
    });

    it('pages', async () => {
      const res = await list('?page=2&pageSize=2').expect(200);
      expect(numbers(res)).toEqual([first]);
      expect((res.body as Page<AdminOrderResponse>).meta.totalPages).toBe(2);
    });

    it.each([
      ['?status=LOST', 'status'],
      ['?category=GARDENING', 'category'],
      ['?cityId=abha', 'cityId'],
      ['?dateFrom=2026-02-30', 'dateFrom'],
      ['?dateFrom=05-12-2026', 'dateFrom'],
      ['?dateFrom=2026-12-07&dateTo=2026-12-05', 'dateTo'],
      ['?sort=price', 'sort'],
      ['?q=' + 'x'.repeat(51), 'q'],
      ['?pageSize=500', 'pageSize'],
      ['?page=1e300', 'page'],
    ])('rejects %s (400 on %s)', async (query, field) => {
      const res = await list(query).expect(400);
      expect(problem(res).code).toBe('VALIDATION_FAILED');
      expect(problem(res).errors?.map((e) => e.field)).toContain(field);
    });
  });

  describe('GET /admin/orders/{id} (US-16)', () => {
    it('shows the order, the customer and the full history with who did what', async () => {
      const res = await get(ids.get(third)!).expect(200);
      const detail = res.body as AdminOrderDetailResponse;
      expect(detail).toMatchObject({
        orderNumber: third,
        status: 'CANCELLED',
        cancellationReason: 'Travelling',
        customer: { id: sara.user.id, phone: '+966551234567' },
        version: 1,
        allowedTransitions: [],
      });
      expect(
        detail.history.map((h) => [
          h.fromStatus,
          h.toStatus,
          h.changedBy.role,
          h.reason,
        ]),
      ).toEqual([
        [null, 'NEW', 'CUSTOMER', null],
        ['NEW', 'CANCELLED', 'CUSTOMER', 'Travelling'],
      ]);
      expect(detail.history[1].changedBy).toEqual({
        id: sara.user.id,
        fullName: 'Sara',
        role: 'CUSTOMER',
      });
    });

    it('lists the next statuses an admin may choose', async () => {
      const res = await get(ids.get(first)!).expect(200);
      expect((res.body as AdminOrderDetailResponse).allowedTransitions).toEqual(
        ['CONFIRMED', 'CANCELLED'],
      );
    });

    it.each([randomUUID(), 'not-a-uuid'])('404 for %s', async (id) => {
      const res = await get(id).expect(404);
      expect(problem(res).code).toBe('NOT_FOUND');
    });
  });
});
