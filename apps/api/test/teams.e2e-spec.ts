import { randomUUID } from 'node:crypto';
import request from 'supertest';
import type { ProblemDetails } from '../src/common/errors/problem-details.filter';
import type { OrderStatus } from '../src/generated/prisma/enums';
import type { TeamResponse } from '../src/teams/team.response';
import {
  createTestApp,
  loginAdmin,
  loginCustomer,
  LoginResult,
  resetDatabase,
  TestApp,
} from './helpers';

describe('US-19 manage teams (e2e)', () => {
  let t: TestApp;
  let admin: string;
  let sara: LoginResult;
  let abhaId: string;
  let khamisId: string;
  let closedCityId: string;
  let optionId: string;

  const http = () => request(t.app.getHttpServer());
  const problem = (res: request.Response) => res.body as ProblemDetails;
  const auth = (r: request.Test, token = admin) =>
    r.set('Authorization', `Bearer ${token}`);
  const list = (query = '', token = admin) =>
    auth(http().get(`/api/v1/admin/teams${query}`), token);
  const create = (body: object, token = admin) =>
    auth(http().post('/api/v1/admin/teams'), token).send(body);
  const update = (id: string, body: object, token = admin) =>
    auth(http().patch(`/api/v1/admin/teams/${id}`), token).send(body);
  const names = (res: request.Response) =>
    (res.body as { data: TeamResponse[] }).data.map((x) => x.name);

  const team = async (
    name: string,
    category: 'CLEANING' | 'PEST_CONTROL' = 'CLEANING',
    cityId = abhaId,
  ) =>
    (await create({ name, category, cityId }).expect(201)).body as TeamResponse;

  /** An order already assigned to the team, made straight in the database. */
  const orderFor = (teamId: string, status: OrderStatus) =>
    t.prisma.order.create({
      data: {
        customerId: sara.user.id,
        serviceOptionId: optionId,
        cityId: abhaId,
        teamId,
        status,
        quotedPriceHalalas: 20000,
        paymentMethod: 'CASH',
        scheduledDate: new Date('2026-12-05T00:00:00Z'),
        timeSlot: new Date('1970-01-01T10:00:00Z'),
        district: 'Al Mansak',
        idempotencyKey: randomUUID(),
      },
    });

  beforeAll(async () => {
    t = await createTestApp();
  });

  beforeEach(async () => {
    await resetDatabase(t.prisma);
    abhaId = (
      await t.prisma.city.create({ data: { nameAr: 'أبها', nameEn: 'Abha' } })
    ).id;
    khamisId = (
      await t.prisma.city.create({
        data: { nameAr: 'خميس مشيط', nameEn: 'Khamis Mushait' },
      })
    ).id;
    closedCityId = (
      await t.prisma.city.create({
        data: { nameAr: 'تثليث', nameEn: 'Tathlith', isActive: false },
      })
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

  describe('access', () => {
    it('needs a login', async () => {
      await http().get('/api/v1/admin/teams').expect(401);
    });

    it('refuses customers with 403 on every route', async () => {
      const x = await team('فريق التنظيف 1');
      await list('', sara.accessToken).expect(403);
      await create(
        { name: 'X team', category: 'CLEANING', cityId: abhaId },
        sara.accessToken,
      ).expect(403);
      await update(x.id, { isActive: false }, sara.accessToken).expect(403);
    });
  });

  describe('POST /admin/teams', () => {
    it('creates an active team with its city and empty workload', async () => {
      const res = await create({
        name: '  فريق التنظيف 1 ',
        category: 'CLEANING',
        cityId: abhaId,
      }).expect(201);
      const { id, ...rest } = res.body as TeamResponse;
      expect(await t.prisma.team.count({ where: { id } })).toBe(1);
      expect(rest).toEqual({
        name: 'فريق التنظيف 1',
        category: 'CLEANING',
        city: { id: abhaId, name: { ar: 'أبها', en: 'Abha' } },
        phone: null,
        isActive: true,
        activeOrders: 0,
        completedOrders: 0,
        averageRating: null,
        ratingCount: 0,
      });
    });

    it('can create a team already inactive', async () => {
      const res = await create({
        name: 'Reserve',
        category: 'CLEANING',
        cityId: abhaId,
        isActive: false,
      }).expect(201);
      expect((res.body as TeamResponse).isActive).toBe(false);
    });

    it('stores the work number as E.164 (US-29)', async () => {
      const res = await create({
        name: 'With number',
        category: 'CLEANING',
        cityId: abhaId,
        phone: ' 0500000101 ',
      }).expect(201);
      expect((res.body as TeamResponse).phone).toBe('+966500000101');
    });

    it('refuses a name already used (409)', async () => {
      await team('فريق التنظيف 1');
      const res = await create({
        name: 'فريق التنظيف 1',
        category: 'PEST_CONTROL',
        cityId: khamisId,
      }).expect(409);
      expect(problem(res).code).toBe('TEAM_NAME_TAKEN');
    });

    it.each([
      [() => randomUUID(), 'an unknown city'],
      [() => closedCityId, 'a city not served'],
    ])('refuses %s (422)', async (city) => {
      const res = await create({
        name: 'New team',
        category: 'CLEANING',
        cityId: city(),
      }).expect(422);
      expect(problem(res).code).toBe('CITY_UNAVAILABLE');
    });

    it.each([
      [{ category: 'CLEANING' }, 'name'],
      [{ name: 'A', category: 'CLEANING' }, 'name'],
      [{ name: 'x'.repeat(101), category: 'CLEANING' }, 'name'],
      [{ name: 'Team', category: 'GARDENING' }, 'category'],
      [{ name: 'Team', category: 'CLEANING', cityId: 'abha' }, 'cityId'],
      [{ name: 'Team', category: 'CLEANING', isActive: 'yes' }, 'isActive'],
      [{ name: 'Team', category: 'CLEANING', phone: '0112345678' }, 'phone'],
      [{ name: 'Team', category: 'CLEANING', phone: 551234567 }, 'phone'],
      [{ name: 'Team', category: 'CLEANING', extra: 1 }, 'extra'],
    ])('rejects %j (400 on %s)', async (body, field) => {
      const res = await create({ cityId: abhaId, ...body }).expect(400);
      expect(problem(res).code).toBe('VALIDATION_FAILED');
      expect(problem(res).errors?.map((e) => e.field)).toContain(field);
    });
  });

  describe('GET /admin/teams', () => {
    it('lists active teams first, then by category and name, with workload', async () => {
      const c2 = await team('Cleaning B');
      const c1 = await team('Cleaning A', 'CLEANING', khamisId);
      const p1 = await team('Pest A', 'PEST_CONTROL');
      await update(c1.id, { isActive: false }).expect(200);

      await orderFor(c2.id, 'CONFIRMED');
      await orderFor(c2.id, 'IN_PROGRESS');
      await orderFor(c2.id, 'COMPLETED');
      await orderFor(c2.id, 'CANCELLED');
      await orderFor(p1.id, 'COMPLETED');

      const res = await list().expect(200);
      const data = (res.body as { data: TeamResponse[] }).data;
      expect(data.map((x) => [x.name, x.isActive])).toEqual([
        ['Cleaning B', true],
        ['Pest A', true],
        ['Cleaning A', false],
      ]);
      expect(data.map((x) => [x.activeOrders, x.completedOrders])).toEqual([
        [2, 1],
        [0, 1],
        [0, 0],
      ]);
    });

    it('filters by category, city and active', async () => {
      await team('Cleaning Abha');
      const k = await team('Cleaning Khamis', 'CLEANING', khamisId);
      await team('Pest Abha', 'PEST_CONTROL');
      await update(k.id, { isActive: false }).expect(200);

      expect(names(await list('?category=PEST_CONTROL').expect(200))).toEqual([
        'Pest Abha',
      ]);
      expect(names(await list(`?cityId=${khamisId}`).expect(200))).toEqual([
        'Cleaning Khamis',
      ]);
      expect(names(await list('?active=true').expect(200))).toEqual([
        'Cleaning Abha',
        'Pest Abha',
      ]);
      expect(names(await list('?active=false').expect(200))).toEqual([
        'Cleaning Khamis',
      ]);
      expect(
        names(await list('?category=CLEANING&active=true').expect(200)),
      ).toEqual(['Cleaning Abha']);
    });

    it('returns an empty list when there are no teams', async () => {
      expect((await list().expect(200)).body).toEqual({ data: [] });
    });

    it.each([
      ['?active=yes', 'active'],
      ['?category=GARDENING', 'category'],
      ['?cityId=abha', 'cityId'],
    ])('rejects %s (400 on %s)', async (query, field) => {
      const res = await list(query).expect(400);
      expect(problem(res).errors?.map((e) => e.field)).toContain(field);
    });
  });

  describe('PATCH /admin/teams/{id}', () => {
    it('renames, moves and deactivates, and returns the workload', async () => {
      const x = await team('Old name');
      await orderFor(x.id, 'ON_THE_WAY');

      const res = await update(x.id, {
        name: 'New name',
        cityId: khamisId,
        isActive: false,
      }).expect(200);
      expect(res.body).toMatchObject({
        name: 'New name',
        city: { id: khamisId },
        isActive: false,
        activeOrders: 1,
      });
    });

    it('changes and removes the work number; other edits keep it (US-29)', async () => {
      const { id } = await team('فريق التنظيف 1');
      const phone = async (body: object) =>
        ((await update(id, body).expect(200)).body as TeamResponse).phone;
      expect(await phone({ phone: '+966500000101' })).toBe('+966500000101');
      expect(await phone({ name: 'Renamed' })).toBe('+966500000101');
      expect(await phone({ phone: '' })).toBeNull();
      expect(await phone({ phone: '0500000102' })).toBe('+966500000102');
      expect(await phone({ phone: null })).toBeNull();
      const bad = await update(id, { phone: '12345' }).expect(400);
      expect(problem(bad).errors?.[0].field).toBe('phone');
    });

    it('deactivating keeps the team and its orders (history stays)', async () => {
      const x = await team('Team');
      const order = await orderFor(x.id, 'COMPLETED');
      await update(x.id, { isActive: false }).expect(200);
      expect(
        (await t.prisma.order.findUniqueOrThrow({ where: { id: order.id } }))
          .teamId,
      ).toBe(x.id);
      await update(x.id, { isActive: true }).expect(200);
    });

    it('changes the category when no order is in progress', async () => {
      const x = await team('Team');
      await orderFor(x.id, 'COMPLETED');
      await orderFor(x.id, 'CANCELLED');
      const res = await update(x.id, { category: 'PEST_CONTROL' }).expect(200);
      expect((res.body as TeamResponse).category).toBe('PEST_CONTROL');
    });

    it('refuses a category change while orders are in progress (BR-04)', async () => {
      const x = await team('Team');
      await orderFor(x.id, 'CONFIRMED');
      const res = await update(x.id, { category: 'PEST_CONTROL' }).expect(422);
      expect(problem(res).code).toBe('TEAM_HAS_ACTIVE_ORDERS');
      // The same category is not a change.
      await update(x.id, { category: 'CLEANING' }).expect(200);
    });

    it('refuses a name another team has (409), but keeps its own', async () => {
      await team('Taken');
      const x = await team('Mine');
      expect(
        problem(await update(x.id, { name: 'Taken' }).expect(409)).code,
      ).toBe('TEAM_NAME_TAKEN');
      await update(x.id, { name: 'Mine' }).expect(200);
    });

    it('refuses a city not served (422)', async () => {
      const x = await team('Team');
      const res = await update(x.id, { cityId: closedCityId }).expect(422);
      expect(problem(res).code).toBe('CITY_UNAVAILABLE');
    });

    it('rejects an empty change (400)', async () => {
      const x = await team('Team');
      const res = await update(x.id, {}).expect(400);
      expect(problem(res).code).toBe('VALIDATION_FAILED');
    });

    it.each([randomUUID(), 'not-a-uuid'])('404 for %s', async (id) => {
      const res = await update(id, { isActive: false }).expect(404);
      expect(problem(res).code).toBe('NOT_FOUND');
    });
  });
});
