import { randomUUID } from 'node:crypto';
import request from 'supertest';
import type { ProblemDetails } from '../src/common/errors/problem-details.filter';
import type { OrderResponse } from '../src/orders/order.response';
import {
  createTestApp,
  loginCustomer,
  LoginResult,
  resetDatabase,
  TestApp,
} from './helpers';

/** 09:00 UTC = 12:00 in Riyadh on 2026-12-04. */
const NOW = new Date('2026-12-04T09:00:00Z');
const TODAY = '2026-12-04';
const TOMORROW = '2026-12-05';

describe('US-06 book a service (e2e)', () => {
  let t: TestApp;
  let customer: LoginResult;
  let abhaId: string;
  let closedCityId: string;
  let roofOptionId: string;
  let inspectionOptionId: string;
  let hiddenOptionId: string;
  let deletedOptionId: string;

  const http = () => request(t.app.getHttpServer());
  const problem = (res: request.Response) => res.body as ProblemDetails;

  const validBody = () => ({
    serviceOptionId: roofOptionId,
    address: { cityId: abhaId, district: ' Al Mansak ', details: 'Villa 12' },
    scheduledDate: TOMORROW,
    timeSlot: '10:00',
    paymentMethod: 'CASH',
    notes: 'Ring the bell twice',
  });

  const book = (
    body: object = validBody(),
    key: string | null = randomUUID(),
    token = customer.accessToken,
  ) => {
    const req = http()
      .post('/api/v1/orders')
      .set('Authorization', `Bearer ${token}`);
    if (key !== null) req.set('Idempotency-Key', key);
    return req.send(body);
  };

  beforeAll(async () => {
    t = await createTestApp([], { clock: () => NOW });
    await resetDatabase(t.prisma);
    const { prisma } = t;

    abhaId = (
      await prisma.city.create({ data: { nameAr: 'أبها', nameEn: 'Abha' } })
    ).id;
    closedCityId = (
      await prisma.city.create({
        data: { nameAr: 'مغلقة', nameEn: 'Closed', isActive: false },
      })
    ).id;

    const base = { descriptionAr: 'وصف', descriptionEn: 'Description' };
    const tank = await prisma.service.create({
      data: {
        ...base,
        category: 'CLEANING',
        slug: 'water-tank-cleaning',
        nameAr: 'تنظيف الخزانات',
        nameEn: 'Water tank cleaning',
        icon: 'water_drop',
        options: {
          create: [
            { labelAr: 'علوي', labelEn: 'Rooftop', priceHalalas: 20000 },
            { labelAr: 'كبير', labelEn: 'Large', priceHalalas: null },
            {
              labelAr: 'محذوف',
              labelEn: 'Deleted',
              priceHalalas: 1,
              deletedAt: new Date(),
            },
          ],
        },
      },
      include: { options: true },
    });
    roofOptionId = tank.options.find((o) => o.labelEn === 'Rooftop')!.id;
    inspectionOptionId = tank.options.find((o) => o.labelEn === 'Large')!.id;
    deletedOptionId = tank.options.find((o) => o.labelEn === 'Deleted')!.id;

    const hidden = await prisma.service.create({
      data: {
        ...base,
        category: 'CLEANING',
        slug: 'hidden',
        nameAr: 'مخفية',
        nameEn: 'Hidden',
        isVisible: false,
        options: {
          create: [{ labelAr: 'خيار', labelEn: 'Option', priceHalalas: 100 }],
        },
      },
      include: { options: true },
    });
    hiddenOptionId = hidden.options[0].id;

    customer = await loginCustomer(t, '0551234567');
  });

  afterAll(async () => {
    await t.app.close();
  });

  // Each test starts with no order waiting, or the limit (BR-09) would add up across tests.
  beforeEach(async () => {
    await t.prisma.order.updateMany({ data: { status: 'COMPLETED' } });
  });

  describe('GET /time-slots', () => {
    const slots = (date: string) =>
      http().get(`/api/v1/time-slots?date=${date}`);

    it('today at 12:00: slots less than 2 hours away are unavailable (BR-02), no login needed', async () => {
      const res = await slots(TODAY).expect(200);
      expect(res.body).toEqual({
        date: TODAY,
        slots: [
          { time: '08:00', available: false },
          { time: '10:00', available: false },
          { time: '12:00', available: false },
          { time: '14:00', available: true },
          { time: '16:00', available: true },
          { time: '18:00', available: true },
        ],
      });
    });

    it('tomorrow is fully available', async () => {
      const res = await slots(TOMORROW).expect(200);
      const body = res.body as { slots: { available: boolean }[] };
      expect(body.slots.every((s) => s.available)).toBe(true);
    });

    it('outside today + 14 days is refused (BR-01)', async () => {
      for (const date of ['2026-12-03', '2026-12-19']) {
        const res = await slots(date).expect(422);
        expect(problem(res).code).toBe('ORDER_SLOT_UNAVAILABLE');
      }
      await slots('2026-12-18').expect(200);
    });

    it('rejects a malformed or impossible date', async () => {
      expect(problem(await slots('04-12-2026').expect(400)).code).toBe(
        'VALIDATION_FAILED',
      );
      expect(problem(await slots('2027-02-29').expect(400)).code).toBe(
        'VALIDATION_FAILED',
      );
      await http().get('/api/v1/time-slots').expect(400);
    });
  });

  describe('POST /orders', () => {
    it('needs a logged-in customer', async () => {
      await http()
        .post('/api/v1/orders')
        .set('Idempotency-Key', randomUUID())
        .send(validBody())
        .expect(401);
    });

    it('creates a NEW cash order with the price copied from the option (BR-03)', async () => {
      const res = await book().expect(201);
      const order = res.body as OrderResponse;

      expect(order.orderNumber).toMatch(/^TM-\d{4,}$/);
      expect(Number(order.orderNumber.slice(3))).toBeGreaterThanOrEqual(1001);
      expect(order).toMatchObject({
        status: 'NEW',
        service: {
          category: 'CLEANING',
          serviceName: { en: 'Water tank cleaning' },
          icon: 'water_drop',
          optionId: roofOptionId,
          optionLabel: { en: 'Rooftop' },
        },
        city: { id: abhaId, name: { ar: 'أبها', en: 'Abha' } },
        district: 'Al Mansak',
        addressDetails: 'Villa 12',
        latitude: null,
        longitude: null,
        scheduledDate: TOMORROW,
        timeSlot: '10:00',
        quotedPrice: { amount: 20000, currency: 'SAR' },
        finalPrice: null,
        paymentMethod: 'CASH',
        paymentStatus: 'UNPAID',
        notes: 'Ring the bell twice',
        team: null,
        rating: null,
      });

      // First history row: created by the customer, from nothing to NEW.
      const history = await t.prisma.orderStatusHistory.findMany({
        where: { orderId: order.id },
      });
      expect(history).toHaveLength(1);
      expect(history[0]).toMatchObject({
        fromStatus: null,
        toStatus: 'NEW',
        changedById: customer.user.id,
      });

      // BR-03: a later price change does not touch the order.
      await t.prisma.serviceOption.update({
        where: { id: roofOptionId },
        data: { priceHalalas: 99900 },
      });
      const stored = await t.prisma.order.findUniqueOrThrow({
        where: { id: order.id },
      });
      expect(stored.quotedPriceHalalas).toBe(20000);
      await t.prisma.serviceOption.update({
        where: { id: roofOptionId },
        data: { priceHalalas: 20000 },
      });
    });

    it('order numbers increase', async () => {
      const a = (await book().expect(201)).body as OrderResponse;
      const b = (await book().expect(201)).body as OrderResponse;
      expect(Number(b.orderNumber.slice(3))).toBe(
        Number(a.orderNumber.slice(3)) + 1,
      );
    });

    it('priced after inspection: quotedPrice is null (BR-07)', async () => {
      const res = await book({
        ...validBody(),
        serviceOptionId: inspectionOptionId,
      }).expect(201);
      expect((res.body as OrderResponse).quotedPrice).toBeNull();
    });

    it('accepts today at 14:00 (exactly 2 hours ahead) and a map pin', async () => {
      const res = await book({
        ...validBody(),
        scheduledDate: TODAY,
        timeSlot: '14:00',
        address: {
          cityId: abhaId,
          district: 'Al Mansak',
          latitude: 18.2164,
          longitude: 42.5053,
        },
      }).expect(201);
      expect(res.body).toMatchObject({ latitude: 18.2164, longitude: 42.5053 });
    });

    describe('idempotency (no duplicate orders on retry)', () => {
      it('a retry with the same key returns the same order with 200', async () => {
        const key = randomUUID();
        const first = (await book(validBody(), key).expect(201))
          .body as OrderResponse;
        const retry = (await book(validBody(), key).expect(200))
          .body as OrderResponse;
        expect(retry.id).toBe(first.id);
        expect(
          await t.prisma.order.count({ where: { idempotencyKey: key } }),
        ).toBe(1);
      });

      it('parallel requests with one key create one order', async () => {
        const key = randomUUID();
        const results = await Promise.all(
          Array.from({ length: 5 }, () => book(validBody(), key)),
        );
        const ids = new Set(results.map((r) => (r.body as OrderResponse).id));
        expect(ids.size).toBe(1);
        expect(results.map((r) => r.status).sort()).toEqual([
          200, 200, 200, 200, 201,
        ]);
        expect(
          await t.prisma.order.count({ where: { idempotencyKey: key } }),
        ).toBe(1);
      });

      it('the same key for a different booking is refused', async () => {
        const key = randomUUID();
        await book(validBody(), key).expect(201);
        const res = await book(
          { ...validBody(), timeSlot: '12:00' },
          key,
        ).expect(422);
        expect(problem(res).code).toBe('IDEMPOTENCY_KEY_REUSED');
      });

      it('keys are per customer: another customer may use the same key', async () => {
        const key = randomUUID();
        await book(validBody(), key).expect(201);
        const other = await loginCustomer(t, '0559876543');
        await book(validBody(), key, other.accessToken).expect(201);
      });

      it('needs a UUID key', async () => {
        const missing = await book(validBody(), null).expect(400);
        expect(problem(missing).errors).toEqual([
          { field: 'Idempotency-Key', code: 'REQUIRED' },
        ]);
        const bad = await book(validBody(), 'abc').expect(400);
        expect(problem(bad).errors?.[0].code).toBe('INVALID_FORMAT');
      });
    });

    describe('at most 5 orders waiting for confirmation (BR-09)', () => {
      const waiting = () => t.prisma.order.count({ where: { status: 'NEW' } });
      const bookFive = async () => {
        for (let i = 0; i < 5; i++) await book().expect(201);
      };

      it('refuses the sixth, until one is confirmed or cancelled', async () => {
        await bookFive();
        const res = await book().expect(422);
        expect(problem(res).code).toBe('ORDER_TOO_MANY_NEW');

        const first = await t.prisma.order.findFirstOrThrow({
          where: { status: 'NEW' },
        });
        await http()
          .post(`/api/v1/orders/${first.id}/cancel`)
          .set('Authorization', `Bearer ${customer.accessToken}`)
          .send({})
          .expect(200);
        await book().expect(201);
      });

      it('holds for requests that arrive together', async () => {
        const all = await Promise.all(Array.from({ length: 12 }, () => book()));
        expect(all.filter((r) => r.status === 201)).toHaveLength(5);
        expect(all.filter((r) => r.status === 422)).toHaveLength(7);
        expect(await waiting()).toBe(5);
      });

      it('still answers a retry of the fifth order, also in parallel', async () => {
        for (let i = 0; i < 4; i++) await book().expect(201);
        const key = randomUUID();
        const both = await Promise.all([
          book(validBody(), key),
          book(validBody(), key),
        ]);
        expect(both.map((r) => r.status).sort()).toEqual([200, 201]);
        await book(validBody(), key).expect(200);
      });

      it('counts each customer alone', async () => {
        await bookFive();
        const other = await loginCustomer(t, '0557654321');
        await book(validBody(), randomUUID(), other.accessToken).expect(201);
      });
    });

    describe('business rules (422)', () => {
      it.each([
        ['today, less than 2 hours ahead (BR-02)', TODAY, '12:00'],
        ['yesterday (BR-01)', '2026-12-03', '10:00'],
        ['15 days ahead (BR-01)', '2026-12-19', '10:00'],
        ['a time that is not a slot', TOMORROW, '09:00'],
        ['after working hours', TOMORROW, '20:00'],
      ])('refuses %s', async (_, scheduledDate, timeSlot) => {
        const res = await book({
          ...validBody(),
          scheduledDate,
          timeSlot,
        }).expect(422);
        expect(problem(res).code).toBe('ORDER_SLOT_UNAVAILABLE');
      });

      it.each([
        ['hidden service', () => hiddenOptionId],
        ['deleted option', () => deletedOptionId],
        ['unknown option', () => randomUUID()],
      ])('refuses a %s', async (_, id) => {
        const res = await book({
          ...validBody(),
          serviceOptionId: id(),
        }).expect(422);
        expect(problem(res).code).toBe('SERVICE_UNAVAILABLE');
      });

      it('refuses an inactive or unknown city', async () => {
        for (const cityId of [closedCityId, randomUUID()]) {
          const res = await book({
            ...validBody(),
            address: { cityId, district: 'Center' },
          }).expect(422);
          expect(problem(res).code).toBe('CITY_UNAVAILABLE');
        }
      });

      it('refuses online payment until a gateway is chosen', async () => {
        const res = await book({
          ...validBody(),
          paymentMethod: 'ONLINE',
        }).expect(422);
        expect(problem(res).code).toBe('PAYMENT_METHOD_UNAVAILABLE');
      });
    });

    describe('validation (400)', () => {
      const fields = async (body: object) =>
        (problem(await book(body).expect(400)).errors ?? []).map(
          (e) => `${e.field}:${e.code}`,
        );

      it('checks every field, including nested address fields', async () => {
        expect(
          await fields({
            serviceOptionId: 'x',
            address: { cityId: abhaId, district: ' a ' },
            scheduledDate: '5/12/2026',
            timeSlot: '10am',
            paymentMethod: 'CARD',
          }),
        ).toEqual(
          expect.arrayContaining([
            'serviceOptionId:INVALID_FORMAT',
            'address.district:IS_LENGTH',
            'scheduledDate:INVALID_FORMAT',
            'timeSlot:INVALID_FORMAT',
            'paymentMethod:INVALID_VALUE',
          ]),
        );
      });

      it('requires the address and refuses unknown fields', async () => {
        const noAddress: Partial<ReturnType<typeof validBody>> = validBody();
        delete noAddress.address;
        expect(await fields(noAddress)).toContain('address:REQUIRED');
        expect(await fields({ ...validBody(), price: 1 })).toContain(
          'price:UNKNOWN_FIELD',
        );
      });

      it('needs latitude and longitude together', async () => {
        expect(
          await fields({
            ...validBody(),
            address: { cityId: abhaId, district: 'Center', latitude: 18.2 },
          }),
        ).toEqual(['address.longitude:REQUIRED']);
      });
    });
  });
});
