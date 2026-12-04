import { Injectable } from '@nestjs/common';
import { Prisma, ServiceOption } from '../generated/prisma/client';
import type { ServiceCategory } from '../generated/prisma/enums';
import { PrismaService } from '../prisma/prisma.service';
import type { ServiceWithOptions } from './catalog.responses';

/** Options still offered, in display order. */
const WITH_OPTIONS = {
  options: {
    where: { deletedAt: null },
    orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }],
  },
} satisfies Prisma.ServiceInclude;

const OPEN_STATUSES = [
  'NEW',
  'CONFIRMED',
  'ON_THE_WAY',
  'IN_PROGRESS',
] as const;

const isUniqueViolation = (e: unknown) =>
  e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002';

/** The dashboard's view of the catalog (US-17, US-18): hidden services included, deleted ones not. */
@Injectable()
export class AdminCatalogRepository {
  constructor(private readonly prisma: PrismaService) {}

  list(): Promise<ServiceWithOptions[]> {
    return this.prisma.service.findMany({
      where: { deletedAt: null },
      include: WITH_OPTIONS,
      orderBy: [{ category: 'asc' }, { sortOrder: 'asc' }, { id: 'asc' }],
    });
  }

  find(id: string): Promise<ServiceWithOptions | null> {
    return this.prisma.service.findFirst({
      where: { id, deletedAt: null },
      include: WITH_OPTIONS,
    });
  }

  findOption(serviceId: string, id: string): Promise<ServiceOption | null> {
    return this.prisma.serviceOption.findFirst({
      where: { id, serviceId, deletedAt: null, service: { deletedAt: null } },
    });
  }

  /** Orders ever booked per service (deleted options included), for the "used by N orders" hint. */
  async orderCounts(serviceIds: string[]): Promise<Map<string, number>> {
    const rows = await this.prisma.serviceOption.findMany({
      where: { serviceId: { in: serviceIds } },
      select: { serviceId: true, _count: { select: { orders: true } } },
    });
    const counts = new Map<string, number>();
    for (const r of rows) {
      counts.set(r.serviceId, (counts.get(r.serviceId) ?? 0) + r._count.orders);
    }
    return counts;
  }

  openOrders(serviceId: string): Promise<number> {
    return this.prisma.order.count({
      where: {
        serviceOption: { serviceId },
        status: { in: [...OPEN_STATUSES] },
      },
    });
  }

  /** Next display position at the end of a category: 10, 20, 30… */
  async nextServiceSort(category: ServiceCategory): Promise<number> {
    const { _max } = await this.prisma.service.aggregate({
      where: { category, deletedAt: null },
      _max: { sortOrder: true },
    });
    return (_max.sortOrder ?? 0) + 10;
  }

  async nextOptionSort(serviceId: string): Promise<number> {
    const { _max } = await this.prisma.serviceOption.aggregate({
      where: { serviceId, deletedAt: null },
      _max: { sortOrder: true },
    });
    return (_max.sortOrder ?? 0) + 10;
  }

  /** null when the slug is taken. */
  async create(
    data: Prisma.ServiceCreateInput,
  ): Promise<ServiceWithOptions | null> {
    try {
      return await this.prisma.service.create({ data, include: WITH_OPTIONS });
    } catch (e) {
      if (isUniqueViolation(e)) return null;
      throw e;
    }
  }

  /** null when the new slug is taken. */
  async update(
    id: string,
    data: Prisma.ServiceUpdateInput,
  ): Promise<ServiceWithOptions | null> {
    try {
      return await this.prisma.service.update({
        where: { id },
        data,
        include: WITH_OPTIONS,
      });
    } catch (e) {
      if (isUniqueViolation(e)) return null;
      throw e;
    }
  }

  /** Soft delete: old orders keep pointing at the service and its options. */
  async softDelete(id: string): Promise<void> {
    await this.prisma.service.update({
      where: { id },
      data: { deletedAt: new Date(), isVisible: false },
    });
  }

  createOption(
    data: Prisma.ServiceOptionUncheckedCreateInput,
  ): Promise<ServiceOption> {
    return this.prisma.serviceOption.create({ data });
  }

  updateOption(
    id: string,
    data: Prisma.ServiceOptionUpdateInput,
  ): Promise<ServiceOption> {
    return this.prisma.serviceOption.update({ where: { id }, data });
  }

  /**
   * Soft-deletes the option unless it is the service's last one. The service row is locked
   * first, so two deletes at once run one after the other and can't leave the service empty.
   */
  async softDeleteOption(serviceId: string, id: string): Promise<boolean> {
    return this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM services WHERE id = ${serviceId}::uuid FOR UPDATE`;
      const left = await tx.serviceOption.count({
        where: { serviceId, deletedAt: null },
      });
      if (left <= 1) return false;
      await tx.serviceOption.update({
        where: { id },
        data: { deletedAt: new Date() },
      });
      return true;
    });
  }
}
