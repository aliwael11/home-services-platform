import { Injectable } from '@nestjs/common';
import { OtpCode } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class OtpCodesRepository {
  constructor(private readonly prisma: PrismaService) {}

  findLatest(phone: string): Promise<OtpCode | null> {
    return this.prisma.otpCode.findFirst({
      where: { phone },
      orderBy: { createdAt: 'desc' },
    });
  }

  /** Codes sent to this number since `since`, oldest first. */
  findSentSince(
    phone: string,
    since: Date,
  ): Promise<Pick<OtpCode, 'createdAt'>[]> {
    return this.prisma.otpCode.findMany({
      where: { phone, createdAt: { gte: since } },
      orderBy: { createdAt: 'asc' },
      select: { createdAt: true },
    });
  }

  create(data: {
    phone: string;
    codeHash: string;
    expiresAt: Date;
  }): Promise<OtpCode> {
    return this.prisma.otpCode.create({ data });
  }

  /** Every number's old codes, so no phone number stays here for longer than needed. */
  async deleteSentBefore(before: Date): Promise<void> {
    await this.prisma.otpCode.deleteMany({
      where: { createdAt: { lt: before } },
    });
  }

  /**
   * Counts one wrong attempt in a single atomic UPDATE, so parallel requests
   * can't each read "4 attempts" and all slip through. Locks the code when the limit is reached.
   */
  async registerFailedAttempt(
    id: string,
    maxAttempts: number,
    lockUntil: Date,
  ): Promise<{ attempts: number; lockedUntil: Date | null }> {
    const rows = await this.prisma.$queryRaw<
      { attempts: number; locked_until: Date | null }[]
    >`
      UPDATE otp_codes
      SET attempts = attempts + 1,
          locked_until = CASE WHEN attempts + 1 >= ${maxAttempts} THEN ${lockUntil} ELSE locked_until END
      WHERE id = ${id}::uuid
      RETURNING attempts, locked_until`;
    const row = rows[0];
    return { attempts: row.attempts, lockedUntil: row.locked_until };
  }

  /** Marks the code as used. Returns false if another request used it first. */
  async consume(id: string, now: Date): Promise<boolean> {
    const { count } = await this.prisma.otpCode.updateMany({
      where: { id, consumedAt: null },
      data: { consumedAt: now },
    });
    return count === 1;
  }
}
