import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

export type DeletionResult = 'DELETED' | 'HAS_OPEN_ORDERS' | 'NOT_FOUND';

/**
 * US-23 / NFR-PRV-03: removes a customer's personal data and keeps the orders, prices and
 * stars for accounting. When a new column holds personal data, clear it here too.
 */
@Injectable()
export class AccountDeletionRepository {
  constructor(private readonly prisma: PrismaService) {}

  deleteCustomer(userId: string, now: Date): Promise<DeletionResult> {
    return this.prisma.$transaction(async (tx) => {
      // Waits for bookings in progress (`lockActiveUser`) and blocks new ones until we commit.
      const [user] = await tx.$queryRaw<{ phone: string }[]>`
        SELECT phone FROM users
        WHERE id = ${userId}::uuid AND role = 'CUSTOMER' AND deleted_at IS NULL
        FOR UPDATE`;
      if (!user) return 'NOT_FOUND';

      const open = await tx.order.count({
        where: {
          customerId: userId,
          status: { notIn: ['COMPLETED', 'CANCELLED'] },
        },
      });
      if (open > 0) return 'HAS_OPEN_ORDERS';

      await tx.order.updateMany({
        where: { customerId: userId },
        data: {
          district: '', // typed by the customer, so it can hold a full address
          addressDetails: null,
          latitude: null,
          longitude: null,
          notes: null,
          cancellationReason: null,
        },
      });
      await tx.orderStatusHistory.updateMany({
        where: { order: { customerId: userId } },
        data: { reason: null },
      });
      await tx.rating.updateMany({
        where: { order: { customerId: userId } },
        data: { comment: null },
      });
      await tx.deviceToken.deleteMany({ where: { userId } });
      await tx.otpCode.deleteMany({ where: { phone: user.phone } });
      await tx.refreshToken.updateMany({
        where: { userId, revokedAt: null },
        data: { revokedAt: now },
      });
      await tx.user.update({
        where: { id: userId },
        data: { phone: null, fullName: null, deletedAt: now },
      });
      return 'DELETED';
    });
  }
}
