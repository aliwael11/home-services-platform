import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import {
  createTestApp,
  loginAdmin,
  loginCustomer,
  resetDatabase,
  TestApp,
} from './helpers';

interface Route {
  method: 'get' | 'post' | 'patch' | 'put' | 'delete';
  path: string;
}

/** Routes anyone may call. A new public route must be added here on purpose. */
const PUBLIC = [
  'get /api/v1/health',
  'post /api/v1/auth/otp/request',
  'post /api/v1/auth/otp/verify',
  'post /api/v1/auth/refresh',
  'post /api/v1/admin/auth/login',
  'get /api/v1/cities',
  'get /api/v1/services',
  'get /api/v1/services/:serviceId',
  'get /api/v1/time-slots',
];
/** Routes for any logged-in user, customer or admin. */
const ANY_USER = [
  'post /api/v1/auth/logout',
  'get /api/v1/me',
  'patch /api/v1/me',
];

/** Every route the app really has, read from Express, so a new one can't be forgotten here. */
function routesOf(app: INestApplication<App>): Route[] {
  const express = app.getHttpAdapter().getInstance() as {
    router: {
      stack: { route?: { path: string; methods: Record<string, boolean> } }[];
    };
  };
  return express.router.stack.flatMap(({ route }) =>
    // Nest registers its middleware as a catch-all route; that one is not an endpoint.
    route && !route.path.includes('*')
      ? Object.keys(route.methods).map((method) => ({
          method: method as Route['method'],
          path: route.path,
        }))
      : [],
  );
}

/** NFR-SEC-04, OWASP A01: who may call what, checked for every route. */
describe('Access control (e2e)', () => {
  let test: TestApp;
  let routes: Route[];
  const name = (r: Route) => `${r.method} ${r.path}`;
  const call = (r: Route, token?: string) => {
    const path = r.path.replace(
      /:\w+/g,
      '00000000-0000-4000-8000-000000000000',
    );
    const req = request(test.app.getHttpServer())[r.method](path);
    return token ? req.set('Authorization', `Bearer ${token}`) : req;
  };
  const statuses = async (list: Route[], token?: string) => {
    const result: Record<string, number> = {};
    for (const r of list) result[name(r)] = (await call(r, token)).status;
    return result;
  };
  const all = (list: Route[], status: number) =>
    Object.fromEntries(list.map((r) => [name(r), status]));

  beforeAll(async () => {
    test = await createTestApp();
    await resetDatabase(test.prisma);
    routes = routesOf(test.app);
  });

  afterAll(async () => {
    await test.app.close();
  });

  it('finds the routes, and every listed exception is a real one', () => {
    expect(routes.length).toBeGreaterThan(25);
    expect(routes.map(name)).toEqual(
      expect.arrayContaining([...PUBLIC, ...ANY_USER]),
    );
  });

  it('refuses every other route without a login', async () => {
    const closed = routes.filter((r) => !PUBLIC.includes(name(r)));
    expect(await statuses(closed)).toEqual(all(closed, 401));
  });

  it('refuses every admin route to a customer', async () => {
    const { accessToken } = await loginCustomer(test);
    const admin = routes.filter(
      (r) => r.path.includes('/admin/') && !PUBLIC.includes(name(r)),
    );
    expect(admin.length).toBeGreaterThan(10);
    expect(await statuses(admin, accessToken)).toEqual(all(admin, 403));
  });

  it('refuses every customer route to an admin', async () => {
    const token = await loginAdmin(test);
    const customer = routes.filter(
      (r) =>
        !r.path.includes('/admin/') &&
        !PUBLIC.includes(name(r)) &&
        !ANY_USER.includes(name(r)),
    );
    expect(customer.length).toBeGreaterThan(5);
    expect(await statuses(customer, token)).toEqual(all(customer, 403));
  });
});
