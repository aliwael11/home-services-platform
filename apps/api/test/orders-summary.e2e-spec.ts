import { randomUUID } from 'node:crypto';
import request from 'supertest';
import type { OrderStatus } from '../src/generated/prisma/enums';
import type { OrdersSummaryResponse } from '../src/orders/admin-orders.service';
import type { StatsResponse } from '../src/reports/stats.service';
import {
  createTestApp,
  loginAdmin,
  loginCustomer,
  LoginResult,
  resetDatabase,
  TestApp,
} from './helpers';

describe('US-26 orders summary (e2e)', () => {
  /** Still 28 February in UTC, already 1 March 00:30 in Riyadh. */
  let now = new Date('2027-02-28T21:30:00Z');
  let t: TestApp;
  let admin: string;
  let sara: LoginResult;
  let cityId: string;
  let optionId: string;

  const get = (path: string, token?: string) => {
    const req = request(t.app.getHttpServer()).get(`/api/v1${path}`);
    return token ? req.set('Authorization', `Bearer ${token}`) : req;
  };
  const summary = async () => {
    const res = await get('/admin/orders/summary', admin).expect(200);
    return res.body as OrdersSummaryResponse;
  };
  const order = (
    date: string,
    status: OrderStatus,
    price: { quoted?: number | null; final?: number } = {},
  ) =>
    t.prisma.order.create({
      data: {
        customerId: sara.user.id,
        serviceOptionId: optionId,
        cityId,
        status,
        quotedPriceHalalas: price.quoted === undefined ? 20000 : price.quoted,
        finalPriceHalalas: price.final ?? null,
        paymentMethod: 'CASH',
        scheduledDate: new Date(`${date}T00:00:00Z`),
        timeSlot: new Date('1970-01-01T10:00:00Z'),
        district: 'Al Mansak',
        idempotencyKey: randomUUID(),
      },
    });

  beforeAll(async () => {
    t = await createTestApp([], { clock: () => now });
    await resetDatabase(t.prisma);
    cityId = (
      await t.prisma.city.create({ data: { nameAr: 'أبها', nameEn: 'Abha' } })
    ).id;
    const service = await t.prisma.service.create({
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
    });
    optionId = service.options[0].id;
    sara = await loginCustomer(t, '0551234567');
    admin = await loginAdmin(t);
  });

  afterAll(async () => {
    await t.app.close();
  });

  it('is all zeros without orders', async () => {
    expect(await summary()).toEqual({
      new: 0,
      inProgress: 0,
      completedToday: 0,
      monthRevenue: { amount: 0, currency: 'SAR' },
    });
  });

  it('counts open orders of any date, and today and this month in Riyadh', async () => {
    await order('2025-01-01', 'NEW');
    await order('2027-03-05', 'NEW');
    await order('2027-02-20', 'CONFIRMED');
    await order('2027-03-01', 'ON_THE_WAY');
    await order('2027-04-02', 'IN_PROGRESS');
    await order('2027-03-01', 'CANCELLED', { final: 99900 });
    // Today: the final price wins over the quote; neither adds 0.
    await order('2027-03-01', 'COMPLETED', { final: 35050 });
    await order('2027-03-01', 'COMPLETED', { quoted: null });
    // This month, up to its last day, and just outside it.
    await order('2027-03-31', 'COMPLETED');
    await order('2027-02-28', 'COMPLETED', { final: 70000 });
    await order('2027-04-01', 'COMPLETED', { final: 80000 });

    expect(await summary()).toEqual({
      new: 2,
      inProgress: 3,
      completedToday: 2,
      monthRevenue: { amount: 55050, currency: 'SAR' },
    });
  });

  it('agrees with the reports for the same dates', async () => {
    const stats = async (from: string, to: string) =>
      (
        (
          await get(`/admin/stats?dateFrom=${from}&dateTo=${to}`, admin).expect(
            200,
          )
        ).body as StatsResponse
      ).totals;
    const s = await summary();
    expect(s.completedToday).toBe(
      (await stats('2027-03-01', '2027-03-01')).completed,
    );
    expect(s.monthRevenue).toEqual(
      (await stats('2027-03-01', '2027-03-31')).revenue,
    );
  });

  it('is still February half an hour before midnight in Riyadh', async () => {
    now = new Date('2027-02-28T20:30:00Z');
    expect(await summary()).toMatchObject({
      completedToday: 1,
      monthRevenue: { amount: 70000 },
    });
  });

  it('is for admins only', async () => {
    await get('/admin/orders/summary').expect(401);
    await get('/admin/orders/summary', sara.accessToken).expect(403);
  });
});
