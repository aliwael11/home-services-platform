import { randomUUID } from 'node:crypto';
import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { LoggerModule } from 'nestjs-pino';
import type { Env } from '../../config/env';
import { REDACTED_PATHS, withoutQueryString } from './request-log';

const REQUEST_ID_HEADER = 'x-request-id';
const VALID_REQUEST_ID = /^[\w-]{1,64}$/;

/**
 * Structured JSON logs (pino) with a request ID on every line (NFR-OBS-01).
 * A valid incoming X-Request-Id is reused so a request can be traced across services;
 * the ID is always echoed back in the response header.
 */
@Module({
  imports: [
    LoggerModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) => ({
        pinoHttp: {
          level: config.get('LOG_LEVEL', { infer: true }),
          genReqId: (req, res) => {
            const incoming = req.headers[REQUEST_ID_HEADER];
            const id =
              typeof incoming === 'string' && VALID_REQUEST_ID.test(incoming)
                ? incoming
                : `req_${randomUUID()}`;
            res.setHeader(REQUEST_ID_HEADER, id);
            return id;
          },
          redact: REDACTED_PATHS,
          serializers: { req: withoutQueryString },
          autoLogging: { ignore: (req) => req.url === '/api/v1/health' },
          transport:
            config.get('NODE_ENV', { infer: true }) === 'development'
              ? { target: 'pino-pretty', options: { singleLine: true } }
              : undefined,
        },
      }),
    }),
  ],
})
export class LoggingModule {}
