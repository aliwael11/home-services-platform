import { Injectable } from '@nestjs/common';
import { Locale, Prisma, User } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class UsersRepository {
  constructor(private readonly prisma: PrismaService) {}

  findById(id: string): Promise<User | null> {
    return this.prisma.user.findFirst({ where: { id, deletedAt: null } });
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
