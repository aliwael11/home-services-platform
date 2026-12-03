/**
 * Seed data (docs/02-design/database.md §5). Safe to run many times.
 * Run: npm run db:seed -w apps/api
 *
 * Creates the first admin from ADMIN_EMAIL / ADMIN_PASSWORD. There is no public admin sign-up
 * (ADR-0004), so this is how the first account is made. An existing admin is never overwritten.
 */
import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client';
import { hashPassword } from '../src/auth/domain/password';

async function seedAdmin(prisma: PrismaClient): Promise<void> {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (!email || !password) {
    console.log(
      'Admin: skipped (set ADMIN_EMAIL and ADMIN_PASSWORD to create one)',
    );
    return;
  }
  if (password.length < 12) {
    throw new Error('ADMIN_PASSWORD must be at least 12 characters');
  }

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    console.log(`Admin: ${email} already exists, left unchanged`);
    return;
  }
  await prisma.user.create({
    data: {
      role: 'ADMIN',
      email,
      fullName: 'Administrator',
      passwordHash: await hashPassword(password),
    },
  });
  console.log(`Admin: created ${email}`);
}

async function main(): Promise<void> {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error('DATABASE_URL is not set');
  const prisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString }),
  });
  try {
    await seedAdmin(prisma);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((e: unknown) => {
  console.error(e);
  process.exit(1);
});
