import { randomUUID } from 'node:crypto';
import request from 'supertest';
import type { ProblemDetails } from '../src/common/errors/problem-details.filter';
import type { OrderStatus } from '../src/generated/prisma/enums';
import type { StatsResponse } from '../src/reports/stats.service';
import {
  createTestApp,
  loginAdmin,
  loginCustomer,
  LoginResult,
  resetDatabase,
  TestApp,
} from './helpers';

describe('US-22 dashboard stats (e2e)', () => {
  let t: TestApp;
  let admin: string;
  let sara: LoginResult;
  let abhaId: string;
  let khamisId: string;
  let tanksOptionId: string;
  let pestsOptionId: string;
  let tanksId: string;
  let pestsId: string;

  const http = () => request(t.app.getHttpServer());
  const stats = (query: string, token = admin) =>
    http()
      .get(`/api/v1/admin/stats${query}`)
      .set('Authorization', `Bearer ${token}`);
  const body = (res: request.Response) => res.body as StatsResponse;
  const problem = (res: request.Response) => res.body as ProblemDetails;

  /** An order made straight in the database, so dates and prices are exact. */
  const order = (o: {
    date: string;
    status: OrderStatus;
    cityId?: string;
    optionId?: string;
    quoted?: number | null;
    final?: number | null;
  }) =>
    t.prisma.order.create({
      data: {
        customerId: sara.user.id,
        serviceOptionId: o.optionId ?? tanksOptionId,
        cityId: o.cityId ?? abhaId,
        status: o.status,
        quotedPriceHalalas: o.quoted === undefined ? 20000 : o.quoted,
        finalPriceHalalas: o.final ?? null,
        paymentMethod: 'CASH',
        scheduledDate: new Date(`${o.date}T00:00:00Z`),
        timeSlot: new Date('1970-01-01T10:00:00Z'),
        district: 'Al Mansak',
        idempotencyKey: randomUUID(),
      },
    });

  beforeAll(async () => {
    t = await createTestApp();
    await resetDatabase(t.prisma);
    abhaId = (
      await t.prisma.city.create({
        data: { nameAr: 'أبها', nameEn: 'Abha', sortOrder: 1 },
      })
    ).id;
    khamisId = (
      await t.prisma.city.create({
        data: { nameAr: 'خميس مشيط', nameEn: 'Khamis Mushait', sortOrder: 2 },
      })
    ).id;
    await t.prisma.city.create({ data: { nameAr: 'النماص', nameEn: 'Namas' } });
    const service = (category: 'CLEANING' | 'PEST_CONTROL', slug: string) =>
      t.prisma.service.create({
        data: {
          category,
          slug,
          nameAr: `ar-${slug}`,
          nameEn: slug,
          descriptionAr: 'وصف',
          descriptionEn: 'Description',
          options: {
            create: [{ labelAr: 'خيار', labelEn: 'Option', priceHalalas: 1 }],
          },
        },
        include: { options: true },
      });
    const tanks = await service('CLEANING', 'tanks');
    const pests = await service('PEST_CONTROL', 'pests');
    [tanksId, tanksOptionId] = [tanks.id, tanks.options[0].id];
    [pestsId, pestsOptionId] = [pests.id, pests.options[0].id];

    sara = await loginCustomer(t, '0551234567');
    admin = await loginAdmin(t);

    // In February 2027:
    await order({ date: '2027-02-01', status: 'NEW' });
    await order({ date: '2027-02-02', status: 'CONFIRMED' });
    await order({ date: '2027-02-03', status: 'ON_THE_WAY', cityId: khamisId });
    await order({
      date: '2027-02-04',
      status: 'IN_PROGRESS',
      cityId: khamisId,
      optionId: pestsOptionId,
    });
    // Completed: final price wins over the quote; no final price → the quote; neither → 0.
    await order({ date: '2027-02-10', status: 'COMPLETED', final: 35050 });
    await order({
      date: '2027-02-11',
      status: 'COMPLETED',
      cityId: khamisId,
      optionId: pestsOptionId,
    });
    await order({
      date: '2027-02-12',
      status: 'COMPLETED',
      cityId: khamisId,
      optionId: pestsOptionId,
      quoted: null,
    });
    await order({ date: '2027-02-28', status: 'CANCELLED', final: 99900 });
    // Outside February: never counted.
    await order({ date: '2027-01-31', status: 'COMPLETED', final: 50000 });
    await order({ date: '2027-03-01', status: 'NEW' });
  });

  afterAll(async () => {
    await t.app.close();
  });

  it('counts orders by status and sums completed revenue for the period', async () => {
    const res = await stats('?dateFrom=2027-02-01&dateTo=2027-02-28');
    expect(res.status).toBe(200);
    expect(body(res).period).toEqual({
      dateFrom: '2027-02-01',
      dateTo: '2027-02-28',
    });
    expect(body(res).totals).toEqual({
      new: 1,
      inProgress: 3, // confirmed, on the way, in progress
      completed: 3,
      cancelled: 1,
      // 350.50 final + 200.00 quoted + 0 (priced after inspection, never set)
      revenue: { amount: 55050, currency: 'SAR' },
    });
  });

  it('breaks orders down by city and service, busiest first, without empty rows', async () => {
    const res = await stats('?dateFrom=2027-02-01&dateTo=2027-02-28');
    expect(body(res).byCity).toEqual([
      { city: { id: abhaId, name: { ar: 'أبها', en: 'Abha' } }, orders: 4 },
      {
        city: {
          id: khamisId,
          name: { ar: 'خميس مشيط', en: 'Khamis Mushait' },
        },
        orders: 4,
      },
    ]);
    expect(body(res).byService).toEqual([
      { serviceId: tanksId, name: { ar: 'ar-tanks', en: 'tanks' }, orders: 5 },
      { serviceId: pestsId, name: { ar: 'ar-pests', en: 'pests' }, orders: 3 },
    ]);
  });

  it('includes both ends of the period', async () => {
    const res = await stats('?dateFrom=2027-01-31&dateTo=2027-02-01');
    expect(body(res).totals).toMatchObject({ new: 1, completed: 1 });
    expect(body(res).totals.revenue.amount).toBe(50000);
  });

  it('an empty period is all zeros', async () => {
    const res = await stats('?dateFrom=2026-01-01&dateTo=2026-01-31');
    expect(res.status).toBe(200);
    expect(body(res)).toMatchObject({
      totals: {
        new: 0,
        inProgress: 0,
        completed: 0,
        cancelled: 0,
        revenue: { amount: 0, currency: 'SAR' },
      },
      byCity: [],
      byService: [],
    });
  });

  it.each([
    ['', 'dateFrom'],
    ['?dateFrom=2027-02-01', 'dateTo'],
    ['?dateFrom=01-02-2027&dateTo=2027-02-28', 'dateFrom'],
  ])('rejects a missing or malformed date: %s', async (query, field) => {
    const res = await stats(query);
    expect(res.status).toBe(400);
    expect(problem(res).errors?.map((e) => e.field)).toContain(field);
  });

  it.each([
    ['2027-02-30', '2027-03-01', 'INVALID_DATE'],
    ['2027-02-10', '2027-02-01', 'BEFORE_DATE_FROM'],
    ['2027-01-01', '2028-01-02', 'PERIOD_TOO_LONG'],
  ])('rejects %s → %s (%s)', async (from, to, code) => {
    const res = await stats(`?dateFrom=${from}&dateTo=${to}`);
    expect(res.status).toBe(400);
    expect(problem(res).errors?.[0].code).toBe(code);
  });

  it('is for admins only', async () => {
    const query = '?dateFrom=2027-02-01&dateTo=2027-02-28';
    expect((await stats(query, sara.accessToken)).status).toBe(403);
    expect((await http().get(`/api/v1/admin/stats${query}`)).status).toBe(401);
  });
});
