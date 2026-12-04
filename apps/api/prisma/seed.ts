/**
 * Seed data (docs/02-design/database.md §5). Safe to run many times.
 * Run: npm run db:seed -w apps/api
 *
 * Creates the first admin from ADMIN_EMAIL / ADMIN_PASSWORD. There is no public admin sign-up
 * (ADR-0004), so this is how the first account is made. An existing admin is never overwritten.
 *
 * Also adds the Asir cities, the sample catalog and sample teams (prisma/seed-data/catalog.ts). Only missing
 * rows are added: once admins edit the catalog, running the seed again never overwrites them.
 */
import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client';
import { hashPassword } from '../src/auth/domain/password';
import { CITIES, SERVICES, TEAMS } from './seed-data/catalog';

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

async function seedCities(prisma: PrismaClient): Promise<void> {
  const { count } = await prisma.city.createMany({
    data: CITIES.map((c, i) => ({ ...c, sortOrder: (i + 1) * 10 })),
    skipDuplicates: true,
  });
  console.log(`Cities: ${count} added, ${CITIES.length - count} already there`);
}

async function seedCatalog(prisma: PrismaClient): Promise<void> {
  let added = 0;
  for (const [i, { options, ...service }] of SERVICES.entries()) {
    const exists = await prisma.service.findUnique({
      where: { slug: service.slug },
      select: { id: true },
    });
    if (exists) continue;
    await prisma.service.create({
      data: {
        ...service,
        sortOrder: (i + 1) * 10,
        options: {
          create: options.map((o, j) => ({
            labelAr: o.labelAr,
            labelEn: o.labelEn,
            priceHalalas: o.price,
            sortOrder: (j + 1) * 10,
          })),
        },
      },
    });
    added++;
  }
  console.log(
    `Services: ${added} added, ${SERVICES.length - added} already there (sample prices)`,
  );
}

async function seedTeams(prisma: PrismaClient): Promise<void> {
  const cities = await prisma.city.findMany({
    select: { id: true, nameEn: true },
  });
  const cityId = new Map(cities.map((c) => [c.nameEn, c.id]));
  const { count } = await prisma.team.createMany({
    data: TEAMS.map(({ city, ...team }) => {
      const id = cityId.get(city);
      if (!id) throw new Error(`Team ${team.name}: unknown city ${city}`);
      return { ...team, cityId: id };
    }),
    skipDuplicates: true,
  });
  console.log(
    `Teams: ${count} added, ${TEAMS.length - count} already there (sample)`,
  );
}

async function main(): Promise<void> {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error('DATABASE_URL is not set');
  const prisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString }),
  });
  try {
    await seedAdmin(prisma);
    await seedCities(prisma);
    await seedCatalog(prisma);
    await seedTeams(prisma);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((e: unknown) => {
  console.error(e);
  process.exit(1);
});
