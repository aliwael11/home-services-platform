import { Injectable } from '@nestjs/common';
import type { City, Prisma, ServiceCategory } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import type { ServiceWithOptions } from './catalog.responses';

/** What a customer may see: visible, not deleted. Options: not deleted, in display order. */
const VISIBLE: Prisma.ServiceWhereInput = { isVisible: true, deletedAt: null };
const WITH_OPTIONS = {
  options: {
    where: { deletedAt: null },
    orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }],
  },
} satisfies Prisma.ServiceInclude;

/**
 * Prisma's `contains` becomes `LIKE '%…%'` without escaping, so `%` or `_` typed by a user
 * would act as wildcards. Escape them (and the escape character itself) to search plain text.
 */
export function escapeLike(text: string): string {
  return text.replace(/[\\%_]/g, (c) => `\\${c}`);
}

@Injectable()
export class CatalogRepository {
  constructor(private readonly prisma: PrismaService) {}

  listActiveCities(): Promise<City[]> {
    return this.prisma.city.findMany({
      where: { isActive: true },
      orderBy: [{ sortOrder: 'asc' }, { nameEn: 'asc' }],
    });
  }

  listVisibleServices(filter: {
    category?: ServiceCategory;
    q?: string;
  }): Promise<ServiceWithOptions[]> {
    const q = filter.q ? escapeLike(filter.q) : undefined;
    const search = q
      ? {
          OR: [
            { nameAr: { contains: q, mode: 'insensitive' as const } },
            { nameEn: { contains: q, mode: 'insensitive' as const } },
          ],
        }
      : {};
    return this.prisma.service.findMany({
      where: { ...VISIBLE, category: filter.category, ...search },
      include: WITH_OPTIONS,
      orderBy: [{ category: 'asc' }, { sortOrder: 'asc' }, { id: 'asc' }],
    });
  }

  findVisibleService(id: string): Promise<ServiceWithOptions | null> {
    return this.prisma.service.findFirst({
      where: { ...VISIBLE, id },
      include: WITH_OPTIONS,
    });
  }
}
