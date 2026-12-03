import { Injectable } from '@nestjs/common';
import {
  City,
  Prisma,
  Service,
  ServiceOption,
} from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import type { OrderStatus } from '../generated/prisma/enums';
import type { OrderWithHistory, OrderWithRelations } from './order.response';

const INCLUDE = {
  city: true,
  serviceOption: { include: { service: true } },
} satisfies Prisma.OrderInclude;

/** Timeline oldest first; the id (uuid v7) breaks ties within the same millisecond. */
const WITH_HISTORY = {
  ...INCLUDE,
  history: { orderBy: [{ createdAt: 'asc' }, { id: 'asc' }] },
} satisfies Prisma.OrderInclude;

export interface StatusChange {
  orderId: string;
  from: OrderStatus;
  to: OrderStatus;
  changedById: string;
  reason: string | null;
}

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

  /** A customer's own orders, newest first. Never filters by anything from the request but the token's user. */
  async listForCustomer(
    customerId: string,
    page: { skip: number; take: number },
  ): Promise<[OrderWithRelations[], number]> {
    const where = { customerId } satisfies Prisma.OrderWhereInput;
    return this.prisma.$transaction([
      this.prisma.order.findMany({
        where,
        include: INCLUDE,
        orderBy: [{ createdAt: 'desc' }, { orderNumber: 'desc' }],
        ...page,
      }),
      this.prisma.order.count({ where }),
    ]);
  }

  /** null for an unknown order and for another customer's order alike. */
  findForCustomer(
    customerId: string,
    id: string,
  ): Promise<OrderWithHistory | null> {
    return this.prisma.order.findFirst({
      where: { id, customerId },
      include: WITH_HISTORY,
    });
  }

  findWithHistory(id: string): Promise<OrderWithHistory | null> {
    return this.prisma.order.findUnique({
      where: { id },
      include: WITH_HISTORY,
    });
  }

  /**
   * Moves the order only if it is still in `from` (a conditional update), and writes
   * the history row in the same transaction. Returns false when another request
   * changed the status first, so two parallel changes can never both win.
   */
  async changeStatus(change: StatusChange): Promise<boolean> {
    const { orderId, from, to, changedById, reason } = change;
    return this.prisma.$transaction(async (tx) => {
      const { count } = await tx.order.updateMany({
        where: { id: orderId, status: from },
        data: {
          status: to,
          version: { increment: 1 },
          ...(to === 'CANCELLED' ? { cancellationReason: reason } : {}),
        },
      });
      if (count === 0) return false;
      await tx.orderStatusHistory.create({
        data: { orderId, fromStatus: from, toStatus: to, changedById, reason },
      });
      return true;
    });
  }
}
