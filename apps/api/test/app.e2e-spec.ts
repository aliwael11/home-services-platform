import { Body, Controller, INestApplication, Post } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { IsNotEmpty, Matches } from 'class-validator';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/app.setup';
import { Public } from '../src/auth/public.decorator';
import type { ProblemDetails } from '../src/common/errors/problem-details.filter';

const problem = (res: request.Response) => res.body as ProblemDetails;

class EchoDto {
  @Matches(/^05\d{8}$/)
  phone!: string;

  @IsNotEmpty()
  name!: string;
}

/** Test-only route to exercise the global validation pipe and error format. */
@Public()
@Controller('test-echo')
class EchoController {
  @Post()
  echo(@Body() body: EchoDto): EchoDto {
    return body;
  }

  @Post('boom')
  boom(): never {
    throw new Error('secret internal detail');
  }
}

describe('API foundation (e2e)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
      controllers: [EchoController],
    }).compile();
    app = configureApp(
      moduleRef.createNestApplication({ bufferLogs: true }),
    ) as INestApplication<App>;
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('GET /api/v1/health checks the database', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/v1/health')
      .expect(200);
    expect(res.body).toEqual({ status: 'ok', database: 'up' });
    expect(res.headers['x-request-id']).toMatch(/^req_/);
  });

  it('reuses a valid incoming X-Request-Id', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/v1/health')
      .set('X-Request-Id', 'trace-123');
    expect(res.headers['x-request-id']).toBe('trace-123');
  });

  it('returns Problem Details for unknown routes', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/v1/nope')
      .expect(404);
    expect(res.headers['content-type']).toMatch(/application\/problem\+json/);
    expect(res.body).toMatchObject({
      type: 'https://altamayoz.dev/errors/not-found',
      status: 404,
      code: 'NOT_FOUND',
      instance: '/api/v1/nope',
    });
    expect(problem(res).requestId).toBe(res.headers['x-request-id']);
  });

  it('returns field errors when validation fails', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/v1/test-echo')
      .send({ phone: '12345', extra: true })
      .expect(400);
    expect(problem(res).code).toBe('VALIDATION_FAILED');
    expect((problem(res).errors ?? []).map((e) => [e.field, e.code])).toEqual(
      expect.arrayContaining([
        ['phone', 'INVALID_FORMAT'],
        ['name', 'REQUIRED'],
        ['extra', 'UNKNOWN_FIELD'],
      ]),
    );
  });

  it('accepts a valid body', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/test-echo')
      .send({ phone: '0512345678', name: 'Ali' })
      .expect(201, { phone: '0512345678', name: 'Ali' });
  });

  it('rejects malformed JSON with 400', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/v1/test-echo')
      .set('Content-Type', 'application/json')
      .send('{"phone":')
      .expect(400);
    expect(problem(res).code).toBe('MALFORMED_REQUEST');
  });

  it('answers 413 for a body that is too big', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/v1/test-echo')
      .send({ phone: '0512345678', name: 'x'.repeat(200_000) })
      .expect(413);
    expect(problem(res).detail).toBeUndefined();
  });

  it('sends security headers, on errors too', async () => {
    for (const path of ['/api/v1/health', '/api/v1/nope']) {
      const { headers } = await request(app.getHttpServer()).get(path);
      expect(headers).toMatchObject({
        'x-content-type-options': 'nosniff',
        'cache-control': 'no-store',
        'content-security-policy': "default-src 'none'; frame-ancestors 'none'",
      });
      expect(headers).not.toHaveProperty('x-powered-by');
    }
  });

  it('hides internal details on unexpected errors', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/v1/test-echo/boom')
      .expect(500);
    expect(problem(res).code).toBe('INTERNAL_ERROR');
    expect(JSON.stringify(res.body)).not.toContain('secret');
  });
});
