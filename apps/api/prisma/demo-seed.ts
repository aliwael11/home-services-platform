/**
 * Demo data for the staging environment (ADR-0008, Sprint 6): two fictional customers and a
 * few orders in every status, so the dashboard and the app have something to show.
 * Run after the normal seed (admin, cities, catalog, teams): npm run db:seed:demo -w apps/api
 *
 * Names and numbers are clearly fictional (05000000xx). Refused with APP_ENV=production.
 * Safe to run many times: if the demo customers exist, nothing is added.
 */
import 'dotenv/config';
import { randomUUID } from 'node:crypto';
import { PrismaPg } from '@prisma/adapter-pg';
import {
  OrderStatus,
  PrismaClient,
  ServiceCategory,
} from '../src/generated/prisma/client';
import { addDays, businessNow } from '../src/orders/domain/booking-rules';
import { dateColumn, timeColumn } from '../src/orders/order.response';

const CUSTOMERS = [
  { phone: '+966500000001', fullName: 'سارة (عميلة تجريبية)' },
  { phone: '+966500000002', fullName: 'خالد (عميل تجريبي)' },
] as const;

interface DemoOrder {
  customer: 0 | 1;
  service: string; // slug
  city: 'Abha' | 'Khamis Mushait';
  district: string;
  /** Days from today (Riyadh): negative = in the past. */
  day: number;
  slot: string;
  /** The status path from NEW, e.g. [CONFIRMED, ON_THE_WAY]. */
  path: OrderStatus[];
  rating?: { stars: number; comment: string };
  cancelReason?: string;
}

const ORDERS: DemoOrder[] = [
  {
    customer: 0,
    service: 'home-villa-cleaning',
    city: 'Abha',
    district: 'حي المنسك',
    day: -6,
    slot: '10:00',
    path: ['CONFIRMED', 'ON_THE_WAY', 'IN_PROGRESS', 'COMPLETED'],
    rating: { stars: 5, comment: 'فريق ممتاز ومنظم' },
  },
  {
    customer: 1,
    service: 'cockroach-control',
    city: 'Khamis Mushait',
    district: 'حي الراقي',
    day: -3,
    slot: '14:00',
    path: ['CONFIRMED', 'ON_THE_WAY', 'IN_PROGRESS', 'COMPLETED'],
  },
  {
    customer: 0,
    service: 'majlis-sofa-cleaning',
    city: 'Abha',
    district: 'حي الموظفين',
    day: 0,
    slot: '16:00',
    path: ['CONFIRMED', 'ON_THE_WAY'],
  },
  {
    customer: 1,
    service: 'water-tank-cleaning',
    city: 'Khamis Mushait',
    district: 'حي الضيافة',
    day: 1,
    slot: '10:00',
    path: ['CONFIRMED'],
  },
  {
    customer: 0,
    service: 'apartment-cleaning',
    city: 'Abha',
    district: 'حي المنسك',
    day: 2,
    slot: '08:00',
    path: [],
  },
  {
    customer: 1,
    service: 'carpet-cleaning',
    city: 'Khamis Mushait',
    district: 'حي الراقي',
    day: -1,
    slot: '12:00',
    path: ['CANCELLED'],
    cancelReason: 'طلب العميل تغيير الموعد',
  },
];

const HOUR_MS = 60 * 60_000;

async function main(): Promise<void> {
  if (process.env.APP_ENV === 'production') {
    throw new Error('The demo seed never runs with APP_ENV=production');
  }
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error('DATABASE_URL is not set');
  const prisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString }),
  });
  try {
    await seedDemo(prisma);
  } finally {
    await prisma.$disconnect();
  }
}

async function seedDemo(prisma: PrismaClient): Promise<void> {
  const existing = await prisma.user.count({
    where: { phone: { in: CUSTOMERS.map((c) => c.phone) } },
  });
  if (existing > 0) {
    console.log('Demo data: already there, left unchanged');
    return;
  }

  const admin = await prisma.user.findFirst({
    where: { role: 'ADMIN', deletedAt: null },
    orderBy: { createdAt: 'asc' },
  });
  if (!admin) {
    throw new Error('Demo data needs an admin: run the normal seed first');
  }

  const customers = await Promise.all(
    CUSTOMERS.map((c) =>
      prisma.user.create({ data: { role: 'CUSTOMER', ...c } }),
    ),
  );
  const today = businessNow(new Date()).date;

  for (const o of ORDERS) {
    const service = await prisma.service.findUniqueOrThrow({
      where: { slug: o.service },
      include: { options: { orderBy: { sortOrder: 'asc' }, take: 1 } },
    });
    const option = service.options[0];
    const city = await prisma.city.findFirstOrThrow({
      where: { nameEn: o.city },
    });
    const team = await findTeam(prisma, service.category, city.id);
    const customer = customers[o.customer];
    const status = o.path.at(-1) ?? 'NEW';
    const assigned = o.path.includes('CONFIRMED');
    const completed = status === 'COMPLETED';
    // Booked a day before the service, each step an hour apart, and never in the future:
    // an order for the day after tomorrow was booked "tomorrow" (test plan, Sprint 6).
    const bookedAt = new Date(
      Math.min(
        dateColumn(addDays(today, o.day - 1)).getTime() + 9 * HOUR_MS,
        Date.now() - (o.path.length + 1) * HOUR_MS,
      ),
    );

    const order = await prisma.order.create({
      data: {
        customerId: customer.id,
        serviceOptionId: option.id,
        cityId: city.id,
        status,
        quotedPriceHalalas: option.priceHalalas,
        finalPriceHalalas: completed ? option.priceHalalas : null,
        paymentMethod: 'CASH',
        paymentStatus: completed ? 'PAID' : 'UNPAID',
        scheduledDate: dateColumn(addDays(today, o.day)),
        timeSlot: timeColumn(o.slot),
        district: o.district,
        cancellationReason: o.cancelReason ?? null,
        idempotencyKey: randomUUID(),
        teamId: assigned ? team.id : null,
        version: o.path.length,
        createdAt: bookedAt,
      },
    });

    const steps: { from: OrderStatus | null; to: OrderStatus }[] = [
      { from: null, to: 'NEW' },
    ];
    for (const to of o.path) steps.push({ from: steps.at(-1)!.to, to });
    await prisma.orderStatusHistory.createMany({
      data: steps.map((s, i) => ({
        orderId: order.id,
        fromStatus: s.from,
        toStatus: s.to,
        changedById: i === 0 ? customer.id : admin.id,
        reason: s.to === 'CANCELLED' ? (o.cancelReason ?? null) : null,
        createdAt: new Date(bookedAt.getTime() + i * HOUR_MS),
      })),
    });

    if (o.rating) {
      // Rated two hours after the last step, not at seed time.
      await prisma.rating.create({
        data: {
          orderId: order.id,
          ...o.rating,
          createdAt: new Date(
            bookedAt.getTime() + (steps.length + 1) * HOUR_MS,
          ),
        },
      });
    }
  }
  console.log(
    `Demo data: ${customers.length} customers and ${ORDERS.length} orders added`,
  );
}

async function findTeam(
  prisma: PrismaClient,
  category: ServiceCategory,
  cityId: string,
) {
  const team =
    (await prisma.team.findFirst({
      where: { category, cityId, isActive: true },
    })) ??
    (await prisma.team.findFirst({ where: { category, isActive: true } }));
  if (!team) throw new Error(`Demo data: no active ${category} team`);
  return team;
}

main().catch((e: unknown) => {
  console.error(e);
  process.exit(1);
});
