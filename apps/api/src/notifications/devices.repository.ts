import { Injectable } from '@nestjs/common';
import type { Platform } from '../generated/prisma/enums';
import { PrismaService } from '../prisma/prisma.service';
import { lockActiveUser } from '../users/active-user';

@Injectable()
export class DevicesRepository {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Saves the token for this user. The same token again only refreshes it; a token last
   * registered by someone else moves to this user (a shared phone, a new login), so a
   * customer never gets another customer's notifications.
   */
  async register(
    userId: string,
    token: string,
    platform: Platform,
  ): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      // The account was deleted meanwhile (US-23): keep nothing.
      if (!(await lockActiveUser(tx, userId))) return;
      await tx.deviceToken.upsert({
        where: { token },
        create: { userId, token, platform },
        update: { userId, platform },
      });
    });
  }

  async tokensFor(userId: string): Promise<string[]> {
    const rows = await this.prisma.deviceToken.findMany({
      where: { userId },
      select: { token: true },
    });
    return rows.map((r) => r.token);
  }

  /** Logout: only the caller's own token goes; anyone else's stays untouched. */
  async removeForUser(userId: string, token: string): Promise<void> {
    await this.prisma.deviceToken.deleteMany({ where: { userId, token } });
  }

  async remove(tokens: string[]): Promise<void> {
    if (tokens.length === 0) return;
    await this.prisma.deviceToken.deleteMany({
      where: { token: { in: tokens } },
    });
  }

  /** What a status notification needs to say, or null if the order is gone. */
  orderNews(orderId: string) {
    return this.prisma.order.findUnique({
      where: { id: orderId },
      select: {
        id: true,
        orderNumber: true,
        status: true,
        cancellationReason: true,
        customerId: true,
        customer: { select: { preferredLocale: true } },
        team: { select: { name: true } },
      },
    });
  }
}
