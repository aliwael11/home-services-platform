import type { Response } from 'express';
import { HealthController } from './health.controller';
import type { PrismaService } from '../prisma/prisma.service';

describe('HealthController', () => {
  const status = jest.fn();
  const res = { status } as unknown as Response;

  beforeEach(() => jest.clearAllMocks());

  it('reports ok when the database answers', async () => {
    const prisma = { ping: jest.fn().mockResolvedValue(undefined) };
    const controller = new HealthController(prisma as unknown as PrismaService);
    await expect(controller.check(res)).resolves.toEqual({
      status: 'ok',
      database: 'up',
    });
    expect(status).not.toHaveBeenCalled();
  });

  it('returns 503 when the database is down', async () => {
    const prisma = { ping: jest.fn().mockRejectedValue(new Error('down')) };
    const controller = new HealthController(prisma as unknown as PrismaService);
    await expect(controller.check(res)).resolves.toEqual({
      status: 'error',
      database: 'down',
    });
    expect(status).toHaveBeenCalledWith(503);
  });
});
