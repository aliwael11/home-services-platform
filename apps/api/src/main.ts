import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { AppModule } from './app.module';
import { configureApp } from './app.setup';
import { startErrorTracking } from './common/error-tracking/error-tracking';
import type { Env } from './config/env';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule, { bufferLogs: true });
  const config = app.get<ConfigService<Env, true>>(ConfigService);
  startErrorTracking({
    dsn: config.get('SENTRY_DSN', { infer: true }),
    environment: config.get('APP_ENV', { infer: true }),
    // Set by Render: the commit that is running.
    release: process.env.RENDER_GIT_COMMIT,
  });
  configureApp(app);
  await app.listen(config.get('PORT', { infer: true }));
}

void bootstrap();
