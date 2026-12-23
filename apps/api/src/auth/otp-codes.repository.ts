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
   * Takes one of the allowed attempts, BEFORE the code is compared, in a single atomic UPDATE.
   * Parallel guesses can't share an attempt, so no more than `maxAttempts` codes are ever
   * compared. The last attempt also locks the number; `consume` lifts that lock if the code
   * was right. Returns false when no attempt is left.
   */
  async takeAttempt(
    id: string,
    maxAttempts: number,
    lockUntil: Date,
  ): Promise<{ taken: boolean; isLast: boolean }> {
    const rows = await this.prisma.$queryRaw<{ attempts: number }[]>`
      UPDATE otp_codes
      SET attempts = attempts + 1,
          locked_until = CASE WHEN attempts + 1 >= ${maxAttempts} THEN ${lockUntil} ELSE locked_until END
      WHERE id = ${id}::uuid AND attempts < ${maxAttempts}
      RETURNING attempts`;
    return {
      taken: rows.length === 1,
      isLast: rows.length === 1 && rows[0].attempts >= maxAttempts,
    };
  }

  /** Marks the code as used. Returns false if another request used it first. */
  async consume(id: string, now: Date): Promise<boolean> {
    const { count } = await this.prisma.otpCode.updateMany({
      where: { id, consumedAt: null },
      data: { consumedAt: now, lockedUntil: null },
    });
    return count === 1;
  }
}
