import { Injectable } from '@nestjs/common';
import type { Platform } from '../generated/prisma/enums';
import { PrismaService } from '../prisma/prisma.service';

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
    await this.prisma.deviceToken.upsert({
      where: { token },
      create: { userId, token, platform },
      update: { userId, platform },
    });
  }

  async tokensFor(userId: string): Promise<string[]> {
    const rows = await this.prisma.deviceToken.findMany({
      where: { userId },
      select: { token: true },
    });
    return rows.map((r) => r.token);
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
