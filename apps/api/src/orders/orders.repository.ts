import { Injectable } from '@nestjs/common';
import {
  City,
  Prisma,
  Rating,
  Service,
  ServiceOption,
} from '../generated/prisma/client';
import { UnauthenticatedError } from '../auth/auth.errors';
import { PrismaService } from '../prisma/prisma.service';
import type { OrderStatus } from '../generated/prisma/enums';
import { lockActiveUser, lockActiveUserAlone } from '../users/active-user';
import { BOOKING_RULES } from './domain/booking-rules';
import { TooManyNewOrdersError } from './orders.errors';
import type { OrderWithHistory, OrderWithRelations } from './order.response';

const INCLUDE = {
  city: true,
  serviceOption: { include: { service: true } },
  team: { select: { id: true, name: true } },
  rating: true,
} satisfies Prisma.OrderInclude;

const CUSTOMER = {
  select: { id: true, fullName: true, phone: true, deletedAt: true },
};

const ADMIN_INCLUDE = {
  ...INCLUDE,
  customer: CUSTOMER,
} satisfies Prisma.OrderInclude;

/** Timeline oldest first; the id (uuid v7) breaks ties within the same millisecond. */
const WITH_HISTORY = {
  ...INCLUDE,
  team: { select: { id: true, name: true, phone: true } },
  history: { orderBy: [{ createdAt: 'asc' }, { id: 'asc' }] },
} satisfies Prisma.OrderInclude;

const ADMIN_WITH_HISTORY = {
  ...ADMIN_INCLUDE,
  history: {
    orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    include: {
      changedBy: { select: { id: true, fullName: true, role: true } },
    },
  },
} satisfies Prisma.OrderInclude;

export type AdminOrderRow = Prisma.OrderGetPayload<{
  include: typeof ADMIN_INCLUDE;
}>;
export type AdminOrderDetailRow = Prisma.OrderGetPayload<{
  include: typeof ADMIN_WITH_HISTORY;
}>;

export interface StatusChange {
  orderId: string;
  from: OrderStatus;
  to: OrderStatus;
  changedById: string;
  reason: string | null;
  /** When given (admin changes, D8), the write also requires this version. */
  version?: number;
}

export interface TeamAssignment {
  orderId: string;
  /** The order's status and version as the admin read them; the write only happens if both still hold. */
  from: 'NEW' | 'CONFIRMED';
  version: number;
  teamId: string;
  changedById: string;
}

export type NewOrder = Omit<
  Prisma.OrderUncheckedCreateInput,
  'id' | 'orderNumber' | 'history'
>;

/** US-26. `monthRevenue` in halalas. */
export interface OrdersSummaryRow {
  new: number;
  inProgress: number;
  completedToday: number;
  monthRevenue: number;
}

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
   * the caller then reads that order instead. Refuses an order over the limit (BR-09).
   */
  async createWithHistory(data: NewOrder): Promise<OrderWithRelations | null> {
    try {
      return await this.prisma.$transaction(async (tx) => {
        if (!(await lockActiveUserAlone(tx, data.customerId))) {
          throw new UnauthenticatedError(); // the account was deleted meanwhile (US-23)
        }
        const { customerId, idempotencyKey } = data;
        const waiting = await tx.order.count({
          where: { customerId, status: 'NEW' },
        });
        if (waiting >= BOOKING_RULES.maxNewOrders) {
          // A parallel request with the same key may have made the last one: that is a retry.
          const same = await tx.order.count({
            where: { customerId, idempotencyKey },
          });
          if (same > 0) return null;
          throw new TooManyNewOrdersError();
        }
        return tx.order.create({
          data: {
            ...data,
            history: {
              create: { toStatus: 'NEW', changedById: data.customerId },
            },
          },
          include: INCLUDE,
        });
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
  /**
   * Saves the rating (US-21). Returns null when the order already has one:
   * the unique `order_id` decides, so two parallel requests can't both win.
   */
  async createRating(
    customerId: string,
    orderId: string,
    stars: number,
    comment: string | null,
  ): Promise<Rating | null> {
    try {
      return await this.prisma.$transaction(async (tx) => {
        if (!(await lockActiveUser(tx, customerId))) {
          throw new UnauthenticatedError(); // the account was deleted meanwhile (US-23)
        }
        return tx.rating.create({ data: { orderId, stars, comment } });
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

  async changeStatus(change: StatusChange): Promise<boolean> {
    const { orderId, from, to, changedById, reason, version } = change;
    return this.prisma.$transaction(async (tx) => {
      const { count } = await tx.order.updateMany({
        where: { id: orderId, status: from, version },
        data: {
          status: to,
          version: { increment: 1 },
          ...(to === 'CANCELLED' ? { cancellationReason: reason } : {}),
        },
      });
      if (count === 0) return false;
      if (to === 'COMPLETED') {
        // Cash is collected when the team finishes the job (PO decision, Sprint 6).
        await tx.order.updateMany({
          where: { id: orderId, paymentMethod: 'CASH' },
          data: { paymentStatus: 'PAID' },
        });
      }
      await tx.orderStatusHistory.create({
        data: { orderId, fromStatus: from, toStatus: to, changedById, reason },
      });
      return true;
    });
  }

  /**
   * US-14: sets the team, and moves a NEW order to CONFIRMED with its history row, in one
   * transaction. Conditional on status and version, so a stale or parallel request changes
   * nothing and gets false.
   */
  async assignTeam(a: TeamAssignment): Promise<boolean> {
    return this.prisma.$transaction(async (tx) => {
      const { count } = await tx.order.updateMany({
        where: { id: a.orderId, status: a.from, version: a.version },
        data: {
          teamId: a.teamId,
          status: 'CONFIRMED',
          version: { increment: 1 },
        },
      });
      if (count === 0) return false;
      if (a.from === 'NEW') {
        await tx.orderStatusHistory.create({
          data: {
            orderId: a.orderId,
            fromStatus: 'NEW',
            toStatus: 'CONFIRMED',
            changedById: a.changedById,
          },
        });
      }
      return true;
    });
  }

  /**
   * US-15 / BR-07: sets the final price while the order is still open and at `version`.
   * Returns false when the order changed or closed meanwhile.
   */
  async setFinalPrice(
    orderId: string,
    version: number,
    amount: number,
  ): Promise<boolean> {
    const { count } = await this.prisma.order.updateMany({
      where: {
        id: orderId,
        version,
        status: { notIn: ['COMPLETED', 'CANCELLED'] },
      },
      data: { finalPriceHalalas: amount, version: { increment: 1 } },
    });
    return count === 1;
  }

  findTeam(id: string) {
    return this.prisma.team.findUnique({ where: { id } });
  }

  /** All orders for the dashboard (US-13), filtered by the caller-built `where`. */
  async listForAdmin(
    where: Prisma.OrderWhereInput,
    orderBy: Prisma.OrderOrderByWithRelationInput[],
    page: { skip: number; take: number },
  ): Promise<[AdminOrderRow[], number]> {
    return this.prisma.$transaction([
      this.prisma.order.findMany({
        where,
        include: ADMIN_INCLUDE,
        orderBy,
        ...page,
      }),
      this.prisma.order.count({ where }),
    ]);
  }

  /** US-26: one aggregate query; no rows are loaded. Revenue as in the reports (US-22). */
  async summary(
    today: string,
    month: { from: string; to: string },
  ): Promise<OrdersSummaryRow> {
    const [row] = await this.prisma.$queryRaw<
      (Omit<OrdersSummaryRow, 'monthRevenue'> & { monthRevenue: bigint })[]
    >`
      SELECT COUNT(*) FILTER (WHERE status = 'NEW')::int AS "new",
             COUNT(*) FILTER (
               WHERE status IN ('CONFIRMED', 'ON_THE_WAY', 'IN_PROGRESS')
             )::int AS "inProgress",
             COUNT(*) FILTER (
               WHERE status = 'COMPLETED' AND scheduled_date = ${today}::date
             )::int AS "completedToday",
             COALESCE(
               SUM(COALESCE(final_price_halalas, quoted_price_halalas, 0)) FILTER (
                 WHERE status = 'COMPLETED'
                   AND scheduled_date BETWEEN ${month.from}::date AND ${month.to}::date
               ),
               0
             )::bigint AS "monthRevenue"
      FROM orders`;
    return { ...row, monthRevenue: Number(row.monthRevenue) };
  }

  findForAdmin(id: string): Promise<AdminOrderDetailRow | null> {
    return this.prisma.order.findUnique({
      where: { id },
      include: ADMIN_WITH_HISTORY,
    });
  }
}
