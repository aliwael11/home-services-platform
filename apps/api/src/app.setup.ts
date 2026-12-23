import type { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { NestExpressApplication } from '@nestjs/platform-express';
import type { NextFunction, Request, Response } from 'express';
import { Logger } from 'nestjs-pino';
import { ProblemDetailsFilter } from './common/errors/problem-details.filter';
import { createValidationPipe } from './common/errors/validation';
import type { Env } from './config/env';

export const API_PREFIX = 'api/v1';

/** The API only returns data, so a browser should never render, frame, sniff or store it. */
const SECURITY_HEADERS = {
  'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'",
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'Strict-Transport-Security': 'max-age=31536000',
  'Cache-Control': 'no-store',
};

/**
 * Global HTTP setup, shared by main.ts and the e2e tests,
 * so tests run against exactly the same app configuration as production.
 */
export function configureApp(app: INestApplication): INestApplication {
  app.useLogger(app.get(Logger));
  const trustProxy = app
    .get<ConfigService<Env, true>>(ConfigService)
    .get('TRUST_PROXY', { infer: true });
  // Makes req.ip the real client IP behind a trusted proxy, so per-IP limits work.
  (app as NestExpressApplication).set('trust proxy', trustProxy);
  (app as NestExpressApplication).disable('x-powered-by');
  app.use((_req: Request, res: Response, next: NextFunction) => {
    res.set(SECURITY_HEADERS);
    next();
  });
  app.setGlobalPrefix(API_PREFIX);
  app.useGlobalPipes(createValidationPipe());
  app.useGlobalFilters(new ProblemDetailsFilter());
  app.enableShutdownHooks();
  return app;
}
