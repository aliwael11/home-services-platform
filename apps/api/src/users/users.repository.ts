import { Injectable } from '@nestjs/common';
import { Locale, Prisma, User } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class UsersRepository {
  constructor(private readonly prisma: PrismaService) {}

  findById(id: string): Promise<User | null> {
    return this.prisma.user.findFirst({ where: { id, deletedAt: null } });
  }

  /** For the auth guard: false once the account is deleted or deactivated. */
  async isActive(id: string): Promise<boolean> {
    const user = await this.prisma.user.findFirst({
      where: { id, isActive: true, deletedAt: null },
      select: { id: true },
    });
    return user !== null;
  }

  /** Updates only the given fields. Returns null if the user no longer exists. */
  async updateProfile(
    id: string,
    data: { fullName?: string; preferredLocale?: Locale },
  ): Promise<User | null> {
    const { count } = await this.prisma.user.updateMany({
      where: { id, deletedAt: null },
      data,
    });
    return count === 1 ? this.findById(id) : null;
  }

  findAdminByEmail(email: string): Promise<User | null> {
    return this.prisma.user.findFirst({
      where: { email, role: 'ADMIN', deletedAt: null },
    });
  }

  /**
   * Counts a failed admin login in one atomic UPDATE. When the limit is reached the account
   * is locked and the counter restarts, so after the lock the admin gets 5 new attempts.
   */
  async registerFailedLogin(
    id: string,
    maxAttempts: number,
    lockUntil: Date,
  ): Promise<{ locked: boolean }> {
    const rows = await this.prisma.$queryRaw<{ locked_until: Date | null }[]>`
      UPDATE users
      SET failed_login_attempts = CASE WHEN failed_login_attempts + 1 >= ${maxAttempts} THEN 0 ELSE failed_login_attempts + 1 END,
          locked_until = CASE WHEN failed_login_attempts + 1 >= ${maxAttempts} THEN ${lockUntil} ELSE locked_until END,
          updated_at = now()
      WHERE id = ${id}::uuid
      RETURNING locked_until`;
    const lockedUntil = rows[0]?.locked_until;
    return { locked: !!lockedUntil && lockedUntil >= lockUntil };
  }

  async clearFailedLogins(id: string): Promise<void> {
    await this.prisma.user.update({
      where: { id },
      data: { failedLoginAttempts: 0, lockedUntil: null },
    });
  }

  findByPhone(phone: string): Promise<User | null> {
    return this.prisma.user.findUnique({ where: { phone } });
  }

  /**
   * Returns the customer with this phone, creating it on first login.
   * Two parallel first logins can race on the unique phone index; the loser re-reads.
   */
  async findOrCreateCustomer(
    phone: string,
  ): Promise<{ user: User; created: boolean }> {
    const existing = await this.findByPhone(phone);
    if (existing) return { user: existing, created: false };
    try {
      const user = await this.prisma.user.create({
        data: { role: 'CUSTOMER', phone },
      });
      return { user, created: true };
    } catch (e) {
      if (
        e instanceof Prisma.PrismaClientKnownRequestError &&
        e.code === 'P2002'
      ) {
        const user = await this.findByPhone(phone);
        if (user) return { user, created: false };
      }
      throw e;
    }
  }
}
