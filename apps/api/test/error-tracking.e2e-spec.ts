import { Body, Controller, INestApplication, Post } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import * as Sentry from '@sentry/node';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/app.setup';
import { Public } from '../src/auth/public.decorator';
import { startErrorTracking } from '../src/common/error-tracking/error-tracking';
import { PrismaService } from '../src/prisma/prisma.service';

/** Test-only routes that fail in the ways a real bug would. */
@Public()
@Controller('test-crash')
class CrashController {
  constructor(private readonly prisma: PrismaService) {}

  @Post('message/:id')
  message(@Body() body: { phone: string; name: string }): never {
    throw new Error(`no team for ${body.phone} (${body.name})`);
  }

  @Post('query/:id')
  async query(@Body() body: { phone: string; name: string }) {
    // A wrong field name: Prisma's message then repeats the whole query.
    const data = { phone: body.phone, fullName: body.name, wrong: 1 };
    await this.prisma.user.create({ data: data as never });
  }
}

/** Reads what would really be sent to Sentry, byte for byte (ADR-0011). */
describe('Error tracking (e2e)', () => {
  let app: INestApplication<App>;
  const sent: string[] = [];

  beforeAll(async () => {
    startErrorTracking({
      dsn: 'https://key@example.invalid/1',
      environment: 'test',
      transport: (options) =>
        Sentry.createTransport(options, ({ body }) => {
          sent.push(
            typeof body === 'string' ? body : Buffer.from(body).toString(),
          );
          return Promise.resolve({ statusCode: 200 });
        }),
    });
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
      controllers: [CrashController],
    }).compile();
    app = configureApp(
      moduleRef.createNestApplication({ bufferLogs: true }),
    ) as INestApplication<App>;
    await app.init();
  });

  beforeEach(() => (sent.length = 0));

  afterAll(async () => {
    await Sentry.close();
    await app.close();
  });

  const crash = async (path: string) => {
    const res = await request(app.getHttpServer())
      .post(`/api/v1/test-crash/${path}/private-id?q=private-search`)
      .set('Authorization', 'Bearer private-token')
      .set('Cookie', 'session=private-cookie')
      .set('X-Forwarded-For', '203.0.113.7')
      .set('User-Agent', 'private-agent')
      .send({ phone: '+966551234567', name: 'سارة أحمد' })
      .expect(500);
    await Sentry.flush();
    return (res.body as { requestId: string }).requestId;
  };

  it.each(['message', 'query'])(
    'reports a crash with its request ID and no personal data (%s)',
    async (path) => {
      const requestId = await crash(path);

      const text = sent.join('\n');
      expect(sent).toHaveLength(1);
      expect(text).toContain(requestId);
      expect(text).toContain(`/api/v1/test-crash/${path}/:id`);
      expect(text).toContain('error-tracking.e2e-spec.ts');
      for (const secret of ['55123', 'سارة', 'private-', '203.0.113']) {
        expect(text).not.toContain(secret);
      }
    },
  );

  it('does not report refused requests', async () => {
    const server = app.getHttpServer();
    await request(server).get('/api/v1/nope').expect(404);
    await request(server).get('/api/v1/me').expect(401);
    await request(server).post('/api/v1/auth/otp/request').expect(400);
    await Sentry.flush();
    expect(sent).toEqual([]);
  });
});
