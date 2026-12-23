import { randomUUID } from 'node:crypto';
import request from 'supertest';
import type { ProblemDetails } from '../src/common/errors/problem-details.filter';
import type { Prisma } from '../src/generated/prisma/client';
import type { OrderStatus } from '../src/generated/prisma/enums';
import type { AdminOrderDetailResponse } from '../src/orders/admin-order.response';
import { lockActiveUser } from '../src/users/active-user';
import {
  createTestApp,
  loginAdmin,
  loginCustomer,
  LoginResult,
  resetDatabase,
  TestApp,
} from './helpers';

/** Every personal value the test stores, so it can look for them afterwards. */
const PERSONAL = {
  phone: '+966551234567',
  fullName: 'Sara Alqahtani',
  district: 'Secret District',
  addressDetails: 'Villa 12 blue door',
  latitude: '18.216797',
  longitude: '42.505345',
  notes: 'Call my brother first',
  reason: 'Travelling with my family',
  comment: 'They met my mother',
  deviceToken: 'sara-device-token',
};

describe('US-23 delete my account (e2e)', () => {
  let t: TestApp;
  let sara: LoginResult;
  let omar: LoginResult;
  let abhaId: string;
  let optionId: string;

  const http = () => request(t.app.getHttpServer());
  const problem = (res: request.Response) => res.body as ProblemDetails;
  const as = (token: string, req: request.Test) =>
    req.set('Authorization', `Bearer ${token}`);
  const deleteMe = (who: LoginResult = sara) =>
    as(who.accessToken, http().delete('/api/v1/me'));
  const book = (who: LoginResult = sara) => {
    const day = new Date(Date.now() + 3 * 86_400_000);
    return as(who.accessToken, http().post('/api/v1/orders'))
      .set('Idempotency-Key', randomUUID())
      .send({
        serviceOptionId: optionId,
        scheduledDate: day.toISOString().slice(0, 10),
        timeSlot: '10:00',
        address: { cityId: abhaId, district: 'Al Mansak' },
        paymentMethod: 'CASH',
      });
  };

  const orderData = (
    customerId: string,
    status: OrderStatus,
  ): Prisma.OrderUncheckedCreateInput => ({
    customerId,
    serviceOptionId: optionId,
    cityId: abhaId,
    status,
    quotedPriceHalalas: 20000,
    finalPriceHalalas: 25000,
    paymentMethod: 'CASH',
    scheduledDate: new Date('2026-12-05T00:00:00Z'),
    timeSlot: new Date('1970-01-01T10:00:00Z'),
    district: PERSONAL.district,
    addressDetails: PERSONAL.addressDetails,
    latitude: PERSONAL.latitude,
    longitude: PERSONAL.longitude,
    notes: PERSONAL.notes,
    cancellationReason: status === 'CANCELLED' ? PERSONAL.reason : null,
    idempotencyKey: randomUUID(),
    history: {
      create: {
        toStatus: status,
        changedById: customerId,
        reason: status === 'CANCELLED' ? PERSONAL.reason : null,
      },
    },
    ...(status === 'COMPLETED'
      ? { rating: { create: { stars: 4, comment: PERSONAL.comment } } }
      : {}),
  });
  const order = async (status: OrderStatus, who: LoginResult = sara) =>
    (await t.prisma.order.create({ data: orderData(who.user.id, status) })).id;

  /** The whole database as text: a table added later is searched too. */
  const dumpDatabase = async (): Promise<string> => {
    const tables = await t.prisma.$queryRaw<{ name: string }[]>`
      SELECT table_name AS name FROM information_schema.tables
      WHERE table_schema = 'public' AND table_type = 'BASE TABLE'
        AND table_name <> '_prisma_migrations'`;
    const parts = await Promise.all(
      tables.map(({ name }) =>
        t.prisma.$queryRawUnsafe<{ row: string }[]>(
          `SELECT row_to_json(x)::text AS row FROM "${name}" x`,
        ),
      ),
    );
    return parts.flatMap((rows) => rows.map((r) => r.row)).join('\n');
  };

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
    omar = await loginCustomer(t, '0557654321');
  });

  afterAll(async () => {
    await t.app.close();
  });

  it('leaves none of the personal data in any table', async () => {
    await as(sara.accessToken, http().patch('/api/v1/me'))
      .send({ fullName: PERSONAL.fullName })
      .expect(200);
    await as(sara.accessToken, http().post('/api/v1/me/devices'))
      .send({ token: PERSONAL.deviceToken, platform: 'IOS' })
      .expect(204);
    await order('COMPLETED');
    await order('CANCELLED');

    const before = await dumpDatabase();
    for (const value of Object.values(PERSONAL)) {
      expect(before).toContain(value); // otherwise the check below proves nothing
    }

    await deleteMe().expect(204);

    const after = await dumpDatabase();
    for (const value of Object.values(PERSONAL)) {
      expect(after).not.toContain(value);
    }
  });

  it('keeps the orders, prices and stars; the admin sees a deleted customer', async () => {
    const id = await order('COMPLETED');
    await deleteMe().expect(204);

    const admin = await loginAdmin(t);
    const res = await as(admin, http().get(`/api/v1/admin/orders/${id}`));
    expect(res.status).toBe(200);
    const body = res.body as AdminOrderDetailResponse;
    expect(body).toMatchObject({
      status: 'COMPLETED',
      quotedPrice: { amount: 20000 },
      finalPrice: { amount: 25000 },
      city: { id: abhaId },
      district: '',
      rating: { stars: 4, comment: null },
      customer: {
        id: sara.user.id,
        fullName: null,
        phone: '',
        deleted: true,
      },
    });
    expect(body.history).toHaveLength(1);

    const other = await order('COMPLETED', omar);
    const list = await as(admin, http().get(`/api/v1/admin/orders/${other}`));
    expect((list.body as AdminOrderDetailResponse).customer.deleted).toBe(
      false,
    );
  });

  it('ends every session at once, access tokens included', async () => {
    await t.prisma
      .$executeRaw`UPDATE otp_codes SET created_at = created_at - interval '2 minutes'`;
    const secondPhone = await loginCustomer(t, '0551234567');
    await deleteMe().expect(204);

    for (const session of [sara, secondPhone]) {
      const res = await as(session.accessToken, http().get('/api/v1/orders'));
      expect(res.status).toBe(401);
      expect(problem(res).code).toBe('UNAUTHORIZED');
      await http()
        .post('/api/v1/auth/refresh')
        .send({ refreshToken: session.refreshToken })
        .expect(401);
    }
    await deleteMe().expect(401);
  });

  it.each<OrderStatus>(['NEW', 'CONFIRMED', 'ON_THE_WAY', 'IN_PROGRESS'])(
    'is refused while an order is %s, and changes nothing',
    async (status) => {
      await order('COMPLETED');
      await order(status);
      const before = await dumpDatabase();

      const res = await deleteMe().expect(409);
      expect(problem(res).code).toBe('ACCOUNT_HAS_OPEN_ORDERS');
      expect(await dumpDatabase()).toBe(before);
    },
  );

  it('the same phone can register again, as a new customer without orders', async () => {
    await order('COMPLETED');
    await deleteMe().expect(204);

    const again = await loginCustomer(t, '0551234567');
    expect(again.user.id).not.toBe(sara.user.id);
    const orders = await as(again.accessToken, http().get('/api/v1/orders'));
    expect((orders.body as { data: unknown[] }).data).toEqual([]);

    // And that account can be deleted too: several rows may have no phone.
    await deleteMe(again).expect(204);
  });

  it("does not touch another customer's data", async () => {
    const id = await order('COMPLETED', omar);
    await deleteMe().expect(204);

    const res = await as(
      omar.accessToken,
      http().get(`/api/v1/orders/${id}`),
    ).expect(200);
    expect(res.body).toMatchObject({
      district: PERSONAL.district,
      notes: PERSONAL.notes,
      rating: { comment: PERSONAL.comment },
    });
  });

  it('needs a customer: 401 without a token, 403 for an admin', async () => {
    await http().delete('/api/v1/me').expect(401);
    await as(await loginAdmin(t), http().delete('/api/v1/me')).expect(403);
  });

  it('an active customer still cannot lose the phone (database check)', async () => {
    await expect(
      t.prisma.user.update({
        where: { id: sara.user.id },
        data: { phone: null },
      }),
    ).rejects.toThrow('users_customer_has_phone');
  });

  describe('a booking at the same moment', () => {
    const settle = () => new Promise((r) => setTimeout(r, 300));

    it('booking first: the deletion waits for it and is refused', async () => {
      let deletion!: Promise<request.Response>;
      await t.prisma.$transaction(async (tx) => {
        await lockActiveUser(tx, sara.user.id);
        await tx.order.create({ data: orderData(sara.user.id, 'NEW') });
        deletion = deleteMe().then((r) => r);
        await settle();
      });
      expect((await deletion).status).toBe(409);
    });

    it('deletion first: the booking waits for it and is refused', async () => {
      let booking!: Promise<request.Response>;
      await t.prisma.$transaction(async (tx) => {
        await tx.user.update({
          where: { id: sara.user.id },
          data: { phone: null, deletedAt: new Date() },
        });
        booking = book().then((r) => r);
        await settle();
      });
      expect((await booking).status).toBe(401);
      expect(await t.prisma.order.count()).toBe(0);
    });

    it('in parallel: exactly one of the two wins', async () => {
      const [booked, deleted] = await Promise.all([book(), deleteMe()]);
      expect([
        [201, 409],
        [401, 204],
      ]).toContainEqual([booked.status, deleted.status]);
    });
  });
});
