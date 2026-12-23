import request from 'supertest';
import type { ProblemDetails } from '../src/common/errors/problem-details.filter';
import type {
  ListedCityResponse,
  ServiceResponse,
} from '../src/catalog/catalog.responses';
import { createTestApp, resetDatabase, TestApp } from './helpers';

interface ListBody<T> {
  data: T[];
}

describe('US-04 browse and US-05 service details (e2e)', () => {
  let t: TestApp;
  let tankId: string;
  let hiddenId: string;
  let deletedId: string;

  const http = () => request(t.app.getHttpServer());
  const problem = (res: request.Response) => res.body as ProblemDetails;
  const services = async (query = ''): Promise<ServiceResponse[]> => {
    const res = await http().get(`/api/v1/services${query}`).expect(200);
    return (res.body as ListBody<ServiceResponse>).data;
  };
  const slugs = (list: ServiceResponse[]) => list.map((s) => s.slug);

  beforeAll(async () => {
    t = await createTestApp();
    await resetDatabase(t.prisma);
    const { prisma } = t;

    await prisma.city.createMany({
      data: [
        { nameAr: 'خميس مشيط', nameEn: 'Khamis Mushait', sortOrder: 20 },
        {
          nameAr: 'أبها',
          nameEn: 'Abha',
          latitude: 18.216,
          longitude: 42.504,
          sortOrder: 10,
        },
        { nameAr: 'مدينة مغلقة', nameEn: 'Inactive town', isActive: false },
      ],
    });

    const base = { descriptionAr: 'وصف', descriptionEn: 'Description' };
    const tank = await prisma.service.create({
      data: {
        ...base,
        category: 'CLEANING',
        slug: 'water-tank-cleaning',
        nameAr: 'تنظيف وتعقيم الخزانات',
        nameEn: 'Water Tank Cleaning',
        icon: 'water_drop',
        sortOrder: 20,
        options: {
          create: [
            {
              labelAr: 'خزان أرضي',
              labelEn: 'Underground',
              priceHalalas: 35000,
              sortOrder: 20,
            },
            {
              labelAr: 'خزان علوي',
              labelEn: 'Rooftop',
              priceHalalas: 20000,
              sortOrder: 10,
            },
            {
              labelAr: 'محذوف',
              labelEn: 'Deleted',
              priceHalalas: 100,
              sortOrder: 5,
              deletedAt: new Date(),
            },
          ],
        },
      },
    });
    tankId = tank.id;
    await prisma.service.create({
      data: {
        ...base,
        category: 'CLEANING',
        slug: 'carpet-cleaning',
        nameAr: 'تنظيف السجاد',
        nameEn: 'Carpet cleaning',
        sortOrder: 10,
      },
    });
    await prisma.service.create({
      data: {
        ...base,
        category: 'PIGEON_CONTROL',
        slug: 'pigeon-control',
        nameAr: 'تركيب طارد الحمام',
        nameEn: 'Pigeon-repellent installation',
        options: {
          create: [{ labelAr: 'شبك', labelEn: 'Nets', priceHalalas: null }],
        },
      },
    });
    await prisma.service.create({
      data: {
        ...base,
        category: 'PEST_CONTROL',
        slug: 'cockroach-control',
        nameAr: 'مكافحة الصراصير',
        nameEn: 'Cockroach control',
      },
    });
    hiddenId = (
      await prisma.service.create({
        data: {
          ...base,
          category: 'CLEANING',
          slug: 'hidden-service',
          nameAr: 'خدمة مخفية',
          nameEn: 'Hidden cleaning',
          isVisible: false,
        },
      })
    ).id;
    deletedId = (
      await prisma.service.create({
        data: {
          ...base,
          category: 'CLEANING',
          slug: 'deleted-service',
          nameAr: 'خدمة محذوفة',
          nameEn: 'Deleted cleaning',
          deletedAt: new Date(),
        },
      })
    ).id;
  });

  afterAll(async () => {
    await t.app.close();
  });

  // Found on staging: Postgres refuses this character, so the API answered 500.
  it('refuses a NUL character in the search, the body and the path', async () => {
    const search = await http().get('/api/v1/services?q=a%00b').expect(400);
    expect(problem(search)).toMatchObject({
      code: 'VALIDATION_FAILED',
      errors: [{ field: 'q', code: 'INVALID_FORMAT' }],
    });
    await http()
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: 'a\0b' })
      .expect(400);
    await http().get('/api/v1/services/a%00b').expect(400);
  });

  describe('GET /cities', () => {
    it('lists active cities in display order, without a login', async () => {
      const res = await http().get('/api/v1/cities').expect(200);
      const { data } = res.body as ListBody<ListedCityResponse>;
      expect(data.map((c) => c.name)).toEqual([
        { ar: 'أبها', en: 'Abha' },
        { ar: 'خميس مشيط', en: 'Khamis Mushait' },
      ]);
      expect(Object.keys(data[0]).sort()).toEqual(['center', 'id', 'name']);
      // Where the map opens (US-07); a city can still be missing its center.
      expect(data.map((c) => c.center)).toEqual([
        { latitude: 18.216, longitude: 42.504 },
        null,
      ]);
    });
  });

  describe('GET /services', () => {
    it('lists only visible services, grouped by category then display order, without a login', async () => {
      expect(slugs(await services())).toEqual([
        'carpet-cleaning',
        'water-tank-cleaning',
        'cockroach-control',
        'pigeon-control',
      ]);
    });

    it('filters by category', async () => {
      expect(slugs(await services('?category=CLEANING'))).toEqual([
        'carpet-cleaning',
        'water-tank-cleaning',
      ]);
    });

    it('searches Arabic and English names, case-insensitive', async () => {
      expect(
        slugs(await services(`?q=${encodeURIComponent('الخزانات')}`)),
      ).toEqual(['water-tank-cleaning']);
      expect(slugs(await services('?q=TANK'))).toEqual(['water-tank-cleaning']);
      expect(slugs(await services('?q=cleaning&category=CLEANING'))).toEqual([
        'carpet-cleaning',
        'water-tank-cleaning',
      ]);
    });

    it('never finds hidden or deleted services by search', async () => {
      expect(await services('?q=hidden')).toEqual([]);
      expect(await services('?q=deleted')).toEqual([]);
    });

    it('treats search wildcards as plain text', async () => {
      expect(await services('?q=%25')).toEqual([]);
      expect(await services('?q=_')).toEqual([]);
      expect(await services('?q=%5C')).toEqual([]);
    });

    it('ignores a blank search', async () => {
      expect(await services('?q=%20%20')).toHaveLength(4);
    });

    it('rejects an unknown category and a too-long search', async () => {
      const bad = await http()
        .get('/api/v1/services?category=GARDENING')
        .expect(400);
      expect(problem(bad).code).toBe('VALIDATION_FAILED');
      const long = await http()
        .get(`/api/v1/services?q=${'a'.repeat(101)}`)
        .expect(400);
      expect(problem(long).code).toBe('VALIDATION_FAILED');
    });

    it('shows the starting price, or null when everything is priced after inspection', async () => {
      const list = await services();
      const bySlug = Object.fromEntries(list.map((s) => [s.slug, s]));
      expect(bySlug['water-tank-cleaning'].startingPrice).toEqual({
        amount: 20000,
        currency: 'SAR',
      });
      expect(bySlug['pigeon-control'].startingPrice).toBeNull();
      expect(bySlug['pigeon-control'].options[0].price).toBeNull();
      expect(bySlug['carpet-cleaning'].startingPrice).toBeNull();
    });
  });

  describe('GET /services/:id', () => {
    it('returns the service with its options in display order, deleted options left out', async () => {
      const res = await http().get(`/api/v1/services/${tankId}`).expect(200);
      const service = res.body as ServiceResponse;
      expect(service.name).toEqual({
        ar: 'تنظيف وتعقيم الخزانات',
        en: 'Water Tank Cleaning',
      });
      expect(service.icon).toBe('water_drop');
      expect(service.options.map((o) => [o.label.en, o.price])).toEqual([
        ['Rooftop', { amount: 20000, currency: 'SAR' }],
        ['Underground', { amount: 35000, currency: 'SAR' }],
      ]);
    });

    it.each([
      ['hidden', () => hiddenId],
      ['deleted', () => deletedId],
      ['unknown', () => '0190a5f2-0000-7000-8000-000000000000'],
      ['malformed', () => 'not-a-uuid'],
    ])('returns 404 for a %s service', async (_, id) => {
      const res = await http().get(`/api/v1/services/${id()}`).expect(404);
      expect(res.headers['content-type']).toContain('application/problem+json');
      expect(problem(res).code).toBe('NOT_FOUND');
    });
  });

  describe('caching (NFR-PERF-04)', () => {
    const ask = (path: string, etag = '""') =>
      http().get(`/api/v1${path}`).set('If-None-Match', etag);

    it.each([['/cities'], ['/services'], ['/services/:id']])(
      '%s: answers 304 without a body while nothing changed',
      async (route) => {
        const path = route.replace(':id', tankId);
        const first = await ask(path).expect(200);
        expect(first.headers['cache-control']).toBe('public, no-cache');
        const again = await ask(path, first.headers.etag).expect(304);
        expect(again.text).toBe('');
      },
    );

    it('sends the new price right after it changes', async () => {
      const path = `/services/${tankId}`;
      const { etag } = (await ask(path).expect(200)).headers;
      const option = await t.prisma.serviceOption.findFirstOrThrow({
        where: { serviceId: tankId, labelEn: 'Rooftop' },
      });
      const setPrice = (priceHalalas: number) =>
        t.prisma.serviceOption.update({
          where: { id: option.id },
          data: { priceHalalas },
        });
      await setPrice(21000);
      const res = await ask(path, etag).expect(200);
      expect((res.body as ServiceResponse).options[0].price).toEqual({
        amount: 21000,
        currency: 'SAR',
      });
      await setPrice(20000);
    });
  });
});
