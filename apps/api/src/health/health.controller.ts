import { Controller, Get, HttpStatus, Logger, Res } from '@nestjs/common';
import type { Response } from 'express';
import { Public } from '../auth/public.decorator';
import { reportError } from '../common/error-tracking/error-tracking';
import { PrismaService } from '../prisma/prisma.service';

export interface HealthStatus {
  status: 'ok' | 'error';
  database: 'up' | 'down';
}

/** Liveness/readiness check for deployment and monitoring (NFR-OBS-02). */
@Public()
@Controller('health')
export class HealthController {
  private readonly logger = new Logger(HealthController.name);

  constructor(private readonly prisma: PrismaService) {}

  @Get()
  async check(
    @Res({ passthrough: true }) res: Response,
  ): Promise<HealthStatus> {
    try {
      await this.prisma.ping();
      return { status: 'ok', database: 'up' };
    } catch (err: unknown) {
      this.logger.error({ err }, 'Database health check failed');
      reportError(err, { method: 'GET', route: '/api/v1/health' });
      res.status(HttpStatus.SERVICE_UNAVAILABLE);
      return { status: 'error', database: 'down' };
    }
  }
}
