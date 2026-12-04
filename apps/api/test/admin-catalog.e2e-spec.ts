import { randomUUID } from 'node:crypto';
import request from 'supertest';
import type { AdminServiceResponse } from '../src/catalog/admin-catalog.responses';
import type {
  ServiceOptionResponse,
  ServiceResponse,
} from '../src/catalog/catalog.responses';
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

const NOW = new Date('2026-12-04T09:00:00Z');
const TOMORROW = '2026-12-05';

describe('US-17 / US-18 admin catalog (e2e)', () => {
  let t: TestApp;
  let admin: string;
  let sara: LoginResult;
  let abhaId: string;

  const http = () => request(t.app.getHttpServer());
  const problem = (res: request.Response) => res.body as ProblemDetails;
  const as = (r: request.Test, token = admin) =>
    r.set('Authorization', `Bearer ${token}`);
  const base = '/api/v1/admin/services';
  const list = (token = admin) => as(http().get(base), token);
  const create = (body: object, token = admin) =>
    as(http().post(base), token).send(body);
  const update = (id: string, body: object, token = admin) =>
    as(http().patch(`${base}/${id}`), token).send(body);
  const remove = (id: string, token = admin) =>
    as(http().delete(`${base}/${id}`), token);
  const addOption = (serviceId: string, body: object) =>
    as(http().post(`${base}/${serviceId}/options`)).send(body);
  const updateOption = (serviceId: string, id: string, body: object) =>
    as(http().patch(`${base}/${serviceId}/options/${id}`)).send(body);
  const removeOption = (serviceId: string, id: string) =>
    as(http().delete(`${base}/${serviceId}/options/${id}`));
  const services = async () =>
    ((await list().expect(200)).body as { data: AdminServiceResponse[] }).data;
  const publicSlugs = async () =>
    (
      (await http().get('/api/v1/services').expect(200)).body as {
        data: ServiceResponse[];
      }
    ).data.map((s) => s.slug);

  const tankBody = (extra: object = {}) => ({
    category: 'CLEANING',
    slug: 'water-tank-cleaning',
    name: { ar: ' تنظيف الخزانات ', en: 'Water tank cleaning' },
    description: { ar: 'تنظيف وتعقيم', en: 'Clean and sanitise' },
    icon: 'water_drop',
    options: [
      { label: { ar: 'خزان أرضي', en: 'Ground tank' }, priceAmount: 20000 },
      { label: { ar: 'خزان كبير', en: 'Large tank' }, priceAmount: null },
    ],
    ...extra,
  });
  const tank = async () =>
    (await create(tankBody()).expect(201)).body as AdminServiceResponse;

  /** An order made straight in the database with the option's price copied (BR-03). */
  const orderFor = (optionId: string, status: OrderStatus, price = 20000) =>
    t.prisma.order.create({
      data: {
        customerId: sara.user.id,
        serviceOptionId: optionId,
        cityId: abhaId,
        status,
        quotedPriceHalalas: price,
        paymentMethod: 'CASH',
        scheduledDate: new Date('2026-12-05T00:00:00Z'),
        timeSlot: new Date('1970-01-01T10:00:00Z'),
        district: 'Al Mansak',
        idempotencyKey: randomUUID(),
      },
    });

  const book = (optionId: string) =>
    http()
      .post('/api/v1/orders')
      .set('Authorization', `Bearer ${sara.accessToken}`)
      .set('Idempotency-Key', randomUUID())
      .send({
        serviceOptionId: optionId,
        address: { cityId: abhaId, district: 'Al Mansak' },
        scheduledDate: TOMORROW,
        timeSlot: '10:00',
        paymentMethod: 'CASH',
      });

  beforeAll(async () => {
    t = await createTestApp([], { clock: () => NOW });
  });

  beforeEach(async () => {
    await resetDatabase(t.prisma);
    abhaId = (
      await t.prisma.city.create({ data: { nameAr: 'أبها', nameEn: 'Abha' } })
    ).id;
    sara = await loginCustomer(t, '0551234567');
    admin = await loginAdmin(t);
  });

  afterAll(async () => {
    await t.app.close();
  });

  it('refuses customers (403) and anonymous calls (401) on every route', async () => {
    const s = await tank();
    const opt = s.options[0].id;
    await http().get(base).expect(401);
    await list(sara.accessToken).expect(403);
    await create(tankBody({ slug: 'x' }), sara.accessToken).expect(403);
    await update(s.id, { isVisible: false }, sara.accessToken).expect(403);
    await remove(s.id, sara.accessToken).expect(403);
    await as(http().post(`${base}/${s.id}/options`), sara.accessToken)
      .send({ label: { ar: 'خيار', en: 'Opt' }, priceAmount: 1 })
      .expect(403);
    await as(http().patch(`${base}/${s.id}/options/${opt}`), sara.accessToken)
      .send({ priceAmount: 1 })
      .expect(403);
    await as(
      http().delete(`${base}/${s.id}/options/${opt}`),
      sara.accessToken,
    ).expect(403);
  });

  describe('services', () => {
    it('creates a visible service with its options in order', async () => {
      const s = await tank();
      expect(s).toMatchObject({
        category: 'CLEANING',
        slug: 'water-tank-cleaning',
        name: { ar: 'تنظيف الخزانات', en: 'Water tank cleaning' },
        icon: 'water_drop',
        isVisible: true,
        sortOrder: 10,
        orderCount: 0,
        startingPrice: { amount: 20000, currency: 'SAR' },
      });
      expect(s.options.map((o) => [o.label.en, o.price, o.sortOrder])).toEqual([
        ['Ground tank', { amount: 20000, currency: 'SAR' }, 10],
        ['Large tank', null, 20],
      ]);
      // Customers see it at once.
      expect(await publicSlugs()).toEqual(['water-tank-cleaning']);
    });

    it('lists hidden services too, by category and display order, with order counts', async () => {
      const a = await tank();
      await create(
        tankBody({ slug: 'pests', category: 'PEST_CONTROL', isVisible: false }),
      ).expect(201);
      const b = (await create(tankBody({ slug: 'carpets' })).expect(201))
        .body as AdminServiceResponse;
      expect(b.sortOrder).toBe(20); // after the tanks in the same category
      await orderFor(a.options[0].id, 'COMPLETED');
      await orderFor(a.options[1].id, 'NEW');

      const data = await services();
      expect(data.map((s) => [s.slug, s.isVisible, s.orderCount])).toEqual([
        ['water-tank-cleaning', true, 2],
        ['carpets', true, 0],
        ['pests', false, 0],
      ]);
    });

    it('a slug already used, even by a deleted service: 409 SERVICE_SLUG_TAKEN', async () => {
      const s = await tank();
      expect(problem(await create(tankBody()).expect(409)).code).toBe(
        'SERVICE_SLUG_TAKEN',
      );
      const other = (await create(tankBody({ slug: 'carpets' })).expect(201))
        .body as AdminServiceResponse;
      expect(
        problem(await update(other.id, { slug: s.slug }).expect(409)).code,
      ).toBe('SERVICE_SLUG_TAKEN');
      await remove(s.id).expect(204);
      await create(tankBody()).expect(409);
    });

    it('edits names, description, icon and order; a blank edit is refused', async () => {
      const s = await tank();
      const res = await update(s.id, {
        name: { ar: 'غسيل الخزانات', en: 'Tank washing' },
        icon: null,
        sortOrder: 5,
      }).expect(200);
      expect(res.body).toMatchObject({
        name: { ar: 'غسيل الخزانات', en: 'Tank washing' },
        description: { en: 'Clean and sanitise' },
        icon: null,
        sortOrder: 5,
      });
      expect(problem(await update(s.id, {}).expect(400)).code).toBe(
        'VALIDATION_FAILED',
      );
    });

    it('changes the category only while no order is open (BR-04)', async () => {
      const s = await tank();
      await orderFor(s.options[0].id, 'COMPLETED');
      await orderFor(s.options[0].id, 'CANCELLED');
      await update(s.id, { category: 'PEST_CONTROL' }).expect(200);

      await orderFor(s.options[0].id, 'CONFIRMED');
      const res = await update(s.id, { category: 'CLEANING' }).expect(422);
      expect(problem(res).code).toBe('SERVICE_HAS_ACTIVE_ORDERS');
      // Sending the current category is not a change.
      await update(s.id, { category: 'PEST_CONTROL', sortOrder: 1 }).expect(
        200,
      );
    });

    it('soft-deletes: gone from both lists, old orders keep their service', async () => {
      const s = await tank();
      const order = await orderFor(s.options[0].id, 'COMPLETED');
      await remove(s.id).expect(204);

      expect(await services()).toEqual([]);
      expect(await publicSlugs()).toEqual([]);
      const kept = await t.prisma.order.findUniqueOrThrow({
        where: { id: order.id },
        include: { serviceOption: { include: { service: true } } },
      });
      expect(kept.serviceOption.service.slug).toBe(s.slug);
      // A deleted service can't be edited or deleted again.
      await update(s.id, { isVisible: true }).expect(404);
      await remove(s.id).expect(404);
    });

    it.each([
      [{ category: 'GARDENING' }, 'category'],
      [{ slug: 'Water Tanks' }, 'slug'],
      [{ slug: 'tanks-' }, 'slug'],
      [{ slug: 'a'.repeat(61) }, 'slug'],
      [{ name: { ar: 'خ', en: 'Tanks' } }, 'name.ar'],
      [{ name: { ar: 'خزانات' } }, 'name.en'],
      [{ description: { ar: '', en: 'x' } }, 'description.ar'],
      [{ icon: 'Water Drop' }, 'icon'],
      [{ sortOrder: -1 }, 'sortOrder'],
      [{ isVisible: 'yes' }, 'isVisible'],
      [{ options: [] }, 'options'],
      [
        { options: [{ label: { ar: 'خيار', en: 'Opt' } }] },
        'options.0.priceAmount',
      ],
      [
        { options: [{ label: { ar: 'خيار', en: 'Opt' }, priceAmount: -5 }] },
        'options.0.priceAmount',
      ],
      [
        { options: [{ label: { ar: 'خيار', en: 'Opt' }, priceAmount: 1.5 }] },
        'options.0.priceAmount',
      ],
      [{ extra: 1 }, 'extra'],
    ])('rejects %j (400 on %s)', async (patch, field) => {
      const res = await create(tankBody(patch)).expect(400);
      expect(problem(res).code).toBe('VALIDATION_FAILED');
      expect(problem(res).errors?.map((e) => e.field)).toContain(field);
    });

    it.each([randomUUID(), 'not-a-uuid'])('404 for %s', async (id) => {
      expect(
        problem(await update(id, { isVisible: false }).expect(404)).code,
      ).toBe('NOT_FOUND');
      await remove(id).expect(404);
      await addOption(id, {
        label: { ar: 'خيار', en: 'Opt' },
        priceAmount: 1,
      }).expect(404);
    });
  });

  describe('US-18 show or hide', () => {
    it('hiding takes effect at once: off the customer list, details 404, cannot be booked (BR-06)', async () => {
      const s = await tank();
      const res = await update(s.id, { isVisible: false }).expect(200);
      expect((res.body as AdminServiceResponse).isVisible).toBe(false);

      expect(await publicSlugs()).toEqual([]);
      await http().get(`/api/v1/services/${s.id}`).expect(404);
      const refused = await book(s.options[0].id).expect(422);
      expect(problem(refused).code).toBe('SERVICE_UNAVAILABLE');
      // Still in the dashboard, marked hidden.
      expect((await services())[0].isVisible).toBe(false);

      await update(s.id, { isVisible: true }).expect(200);
      expect(await publicSlugs()).toEqual([s.slug]);
      await book(s.options[0].id).expect(201);
    });

    it('hidden services stay on existing orders', async () => {
      const s = await tank();
      const order = await orderFor(s.options[0].id, 'NEW');
      await update(s.id, { isVisible: false }).expect(200);
      const mine = await http()
        .get(`/api/v1/orders/${order.id}`)
        .set('Authorization', `Bearer ${sara.accessToken}`)
        .expect(200);
      expect(mine.body).toMatchObject({
        service: { serviceName: { en: 'Water tank cleaning' } },
      });
    });
  });

  describe('options', () => {
    it('adds an option at the end, and the customer list shows it', async () => {
      const s = await tank();
      const res = await addOption(s.id, {
        label: { ar: 'خزان علوي', en: 'Roof tank' },
        priceAmount: 15000,
      }).expect(201);
      expect(res.body).toMatchObject({
        label: { en: 'Roof tank' },
        price: { amount: 15000, currency: 'SAR' },
        sortOrder: 30,
      });
      const pub = (await http().get(`/api/v1/services/${s.id}`).expect(200))
        .body as ServiceResponse;
      expect(pub.options).toHaveLength(3);
      expect(pub.startingPrice).toEqual({ amount: 15000, currency: 'SAR' });
    });

    it('a new price applies to new orders only (BR-03)', async () => {
      const s = await tank();
      const opt = s.options[0].id;
      const old = await orderFor(opt, 'NEW', 20000);

      const res = await updateOption(s.id, opt, { priceAmount: 25000 }).expect(
        200,
      );
      expect((res.body as ServiceOptionResponse).price).toEqual({
        amount: 25000,
        currency: 'SAR',
      });
      expect(
        (await t.prisma.order.findUniqueOrThrow({ where: { id: old.id } }))
          .quotedPriceHalalas,
      ).toBe(20000);
      const fresh = await book(opt).expect(201);
      expect(fresh.body).toMatchObject({
        quotedPrice: { amount: 25000, currency: 'SAR' },
      });
    });

    it('can switch between a fixed price and "after inspection"', async () => {
      const s = await tank();
      const [fixed, inspection] = s.options;
      expect(
        (
          (
            await updateOption(s.id, fixed.id, { priceAmount: null }).expect(
              200,
            )
          ).body as ServiceOptionResponse
        ).price,
      ).toBeNull();
      expect(
        (
          (
            await updateOption(s.id, inspection.id, {
              priceAmount: 30000,
              label: { ar: 'خزان كبير جداً', en: 'Very large tank' },
            }).expect(200)
          ).body as ServiceOptionResponse
        ).label.en,
      ).toBe('Very large tank');
    });

    it('soft-deletes an option: hidden everywhere, old orders keep it, cannot be booked', async () => {
      const s = await tank();
      const [first, second] = s.options;
      const order = await orderFor(first.id, 'COMPLETED');
      await removeOption(s.id, first.id).expect(204);

      expect((await services())[0].options.map((o) => o.id)).toEqual([
        second.id,
      ]);
      expect(
        (await t.prisma.order.findUniqueOrThrow({ where: { id: order.id } }))
          .serviceOptionId,
      ).toBe(first.id);
      expect(problem(await book(first.id).expect(422)).code).toBe(
        'SERVICE_UNAVAILABLE',
      );
      await updateOption(s.id, first.id, { priceAmount: 1 }).expect(404);
    });

    it('keeps the last option: 409 SERVICE_NEEDS_OPTION', async () => {
      const s = await tank();
      await removeOption(s.id, s.options[0].id).expect(204);
      const res = await removeOption(s.id, s.options[1].id).expect(409);
      expect(problem(res).code).toBe('SERVICE_NEEDS_OPTION');
    });

    it('two deletes at once leave at least one option', async () => {
      const s = await tank();
      const results = await Promise.all(
        s.options.map((o) => removeOption(s.id, o.id)),
      );
      expect(results.map((r) => r.status).sort()).toEqual([204, 409]);
      expect((await services())[0].options).toHaveLength(1);
    });

    it('404 for an option of another service, or of a deleted one', async () => {
      const a = await tank();
      const b = (await create(tankBody({ slug: 'carpets' })).expect(201))
        .body as AdminServiceResponse;
      await updateOption(b.id, a.options[0].id, { priceAmount: 1 }).expect(404);
      await removeOption(b.id, a.options[0].id).expect(404);
      await remove(a.id).expect(204);
      await updateOption(a.id, a.options[0].id, { priceAmount: 1 }).expect(404);
      await updateOption(a.id, 'nope', { priceAmount: 1 }).expect(404);
    });

    it.each([
      [{}, 'body'],
      [{ priceAmount: 10_000_001 }, 'priceAmount'],
      [{ priceAmount: '100' }, 'priceAmount'],
      [{ label: { ar: 'خيار' } }, 'label.en'],
      [{ sortOrder: 1.5 }, 'sortOrder'],
    ])('rejects the change %j (400 on %s)', async (body, field) => {
      const s = await tank();
      const res = await updateOption(s.id, s.options[0].id, body).expect(400);
      expect(problem(res).errors?.map((e) => e.field)).toContain(field);
    });
  });
});
