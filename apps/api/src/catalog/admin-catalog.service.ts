import { Injectable } from '@nestjs/common';
import { ValidationFailedError } from '../common/errors/app-error';
import { isUuid } from '../common/uuid';
import type { Prisma } from '../generated/prisma/client';
import { AdminCatalogRepository } from './admin-catalog.repository';
import {
  AdminServiceResponse,
  toAdminServiceResponse,
} from './admin-catalog.responses';
import {
  ServiceOptionResponse,
  ServiceWithOptions,
  toOptionResponse,
} from './catalog.responses';
import {
  NeedsOptionError,
  ServiceHasActiveOrdersError,
  ServiceNotFoundError,
  SlugTakenError,
} from './catalog.errors';
import {
  CreateOptionDto,
  CreateServiceDto,
  UpdateOptionDto,
  UpdateServiceDto,
} from './dto/admin-catalog.dto';

/** Drops keys the client didn't send; refuses an empty change. */
function changesOf<T extends object>(dto: T): Partial<T> {
  const changes = Object.fromEntries(
    Object.entries(dto).filter(([, v]) => v !== undefined),
  ) as Partial<T>;
  if (Object.keys(changes).length === 0) {
    throw new ValidationFailedError([{ field: 'body', code: 'EMPTY' }]);
  }
  return changes;
}

/**
 * US-17 / US-18: the catalog as the operations team edits it. Nothing is ever hard-deleted, and
 * orders copy their price at booking time, so edits never change existing orders (BR-03).
 */
@Injectable()
export class AdminCatalogService {
  constructor(private readonly repo: AdminCatalogRepository) {}

  async list(): Promise<{ data: AdminServiceResponse[] }> {
    const services = await this.repo.list();
    return { data: await this.withCounts(services) };
  }

  async create(dto: CreateServiceDto): Promise<AdminServiceResponse> {
    const created = await this.repo.create({
      category: dto.category,
      slug: dto.slug,
      nameAr: dto.name.ar,
      nameEn: dto.name.en,
      descriptionAr: dto.description.ar,
      descriptionEn: dto.description.en,
      icon: dto.icon ?? null,
      isVisible: dto.isVisible ?? true,
      sortOrder:
        dto.sortOrder ?? (await this.repo.nextServiceSort(dto.category)),
      options: {
        create: dto.options.map((o, i) => ({
          labelAr: o.label.ar,
          labelEn: o.label.en,
          priceHalalas: o.priceAmount,
          sortOrder: o.sortOrder ?? (i + 1) * 10,
        })),
      },
    });
    if (!created) throw new SlugTakenError();
    return toAdminServiceResponse(created, 0);
  }

  async update(
    id: string,
    dto: UpdateServiceDto,
  ): Promise<AdminServiceResponse> {
    const changes = changesOf(dto);
    const service = await this.findService(id);
    if (changes.category && changes.category !== service.category) {
      const open = await this.repo.openOrders(id);
      if (open > 0) throw new ServiceHasActiveOrdersError(open);
    }

    const data: Prisma.ServiceUpdateInput = {
      category: changes.category,
      slug: changes.slug,
      nameAr: changes.name?.ar,
      nameEn: changes.name?.en,
      descriptionAr: changes.description?.ar,
      descriptionEn: changes.description?.en,
      icon: changes.icon,
      isVisible: changes.isVisible,
      sortOrder: changes.sortOrder,
    };
    const updated = await this.repo.update(id, data);
    if (!updated) throw new SlugTakenError();
    return (await this.withCounts([updated]))[0];
  }

  async remove(id: string): Promise<void> {
    await this.findService(id);
    await this.repo.softDelete(id);
  }

  async addOption(
    serviceId: string,
    dto: CreateOptionDto,
  ): Promise<ServiceOptionResponse> {
    await this.findService(serviceId);
    return toOptionResponse(
      await this.repo.createOption({
        serviceId,
        labelAr: dto.label.ar,
        labelEn: dto.label.en,
        priceHalalas: dto.priceAmount,
        sortOrder: dto.sortOrder ?? (await this.repo.nextOptionSort(serviceId)),
      }),
    );
  }

  async updateOption(
    serviceId: string,
    id: string,
    dto: UpdateOptionDto,
  ): Promise<ServiceOptionResponse> {
    const changes = changesOf(dto);
    await this.findOption(serviceId, id);
    return toOptionResponse(
      await this.repo.updateOption(id, {
        labelAr: changes.label?.ar,
        labelEn: changes.label?.en,
        priceHalalas: changes.priceAmount,
        sortOrder: changes.sortOrder,
      }),
    );
  }

  async removeOption(serviceId: string, id: string): Promise<void> {
    await this.findOption(serviceId, id);
    if (!(await this.repo.softDeleteOption(serviceId, id))) {
      throw new NeedsOptionError();
    }
  }

  private async findService(id: string): Promise<ServiceWithOptions> {
    const service = isUuid(id) ? await this.repo.find(id) : null;
    if (!service) throw new ServiceNotFoundError();
    return service;
  }

  private async findOption(serviceId: string, id: string): Promise<void> {
    const found =
      isUuid(serviceId) && isUuid(id)
        ? await this.repo.findOption(serviceId, id)
        : null;
    if (!found) throw new ServiceNotFoundError('Option');
  }

  private async withCounts(
    services: ServiceWithOptions[],
  ): Promise<AdminServiceResponse[]> {
    if (services.length === 0) return [];
    const counts = await this.repo.orderCounts(services.map((s) => s.id));
    return services.map((s) =>
      toAdminServiceResponse(s, counts.get(s.id) ?? 0),
    );
  }
}
