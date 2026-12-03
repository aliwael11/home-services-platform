import { Injectable } from '@nestjs/common';
import {
  City,
  Prisma,
  Service,
  ServiceOption,
} from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import type { OrderWithRelations } from './order.response';

const INCLUDE = {
  city: true,
  serviceOption: { include: { service: true } },
} satisfies Prisma.OrderInclude;

export type NewOrder = Omit<
  Prisma.OrderUncheckedCreateInput,
  'id' | 'orderNumber' | 'history'
>;

@Injectable()
export class OrdersRepository {
  constructor(private readonly prisma: PrismaService) {}

  findByIdempotencyKey(
    customerId: string,
    idempotencyKey: string,
  ): Promise<OrderWithRelations | null> {
    return this.prisma.order.findUnique({
      where: { customerId_idempotencyKey: { customerId, idempotencyKey } },
      include: INCLUDE,
    });
  }

  /** An option a customer may book: option and service not deleted, service visible. */
  findBookableOption(
    id: string,
  ): Promise<(ServiceOption & { service: Service }) | null> {
    return this.prisma.serviceOption.findFirst({
      where: {
        id,
        deletedAt: null,
        service: { isVisible: true, deletedAt: null },
      },
      include: { service: true },
    });
  }

  findActiveCity(id: string): Promise<City | null> {
    return this.prisma.city.findFirst({ where: { id, isActive: true } });
  }

  /**
   * Creates the order and its first history row (null → NEW) in one transaction.
   * Returns null when the same customer + Idempotency-Key won a parallel race:
   * the caller then reads that order instead.
   */
  async createWithHistory(data: NewOrder): Promise<OrderWithRelations | null> {
    try {
      return await this.prisma.order.create({
        data: {
          ...data,
          history: {
            create: { toStatus: 'NEW', changedById: data.customerId },
          },
        },
        include: INCLUDE,
      });
    } catch (e) {
      if (
        e instanceof Prisma.PrismaClientKnownRequestError &&
        e.code === 'P2002'
      ) {
        return null;
      }
      throw e;
    }
  }
}
