import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

export interface StatusTotals {
  new: number;
  inProgress: number;
  completed: number;
  cancelled: number;
  /** Halalas, completed orders only. */
  revenue: number;
}

export interface CityCount {
  id: string;
  nameAr: string;
  nameEn: string;
  orders: number;
}

export interface ServiceCount {
  id: string;
  nameAr: string;
  nameEn: string;
  orders: number;
}

/**
 * US-22: counts over orders whose service date (`scheduled_date`) is in the period,
 * the same date the D2 orders list filters on, so both pages agree.
 * Three aggregate queries; no rows are loaded.
 */
@Injectable()
export class StatsRepository {
  constructor(private readonly prisma: PrismaService) {}

  async totals(from: string, to: string): Promise<StatusTotals> {
    const [row] = await this.prisma.$queryRaw<
      (Omit<StatusTotals, 'revenue'> & { revenue: bigint })[]
    >`
      SELECT COUNT(*) FILTER (WHERE status = 'NEW')::int AS "new",
             COUNT(*) FILTER (
               WHERE status IN ('CONFIRMED', 'ON_THE_WAY', 'IN_PROGRESS')
             )::int AS "inProgress",
             COUNT(*) FILTER (WHERE status = 'COMPLETED')::int AS completed,
             COUNT(*) FILTER (WHERE status = 'CANCELLED')::int AS cancelled,
             -- The final price, else the quoted one (BR-07); bigint so large sums don't overflow.
             COALESCE(
               SUM(COALESCE(final_price_halalas, quoted_price_halalas, 0))
                 FILTER (WHERE status = 'COMPLETED'),
               0
             )::bigint AS revenue
      FROM orders
      WHERE scheduled_date BETWEEN ${from}::date AND ${to}::date`;
    return { ...row, revenue: Number(row.revenue) };
  }

  /** Cities with at least one order, busiest first. */
  byCity(from: string, to: string): Promise<CityCount[]> {
    return this.prisma.$queryRaw<CityCount[]>`
      SELECT c.id, c.name_ar AS "nameAr", c.name_en AS "nameEn",
             COUNT(*)::int AS orders
      FROM orders o
      JOIN cities c ON c.id = o.city_id
      WHERE o.scheduled_date BETWEEN ${from}::date AND ${to}::date
      GROUP BY c.id
      ORDER BY orders DESC, c.sort_order, c.name_en`;
  }

  /** Services with at least one order (hidden or deleted ones too), busiest first. */
  byService(from: string, to: string): Promise<ServiceCount[]> {
    return this.prisma.$queryRaw<ServiceCount[]>`
      SELECT s.id, s.name_ar AS "nameAr", s.name_en AS "nameEn",
             COUNT(*)::int AS orders
      FROM orders o
      JOIN service_options so ON so.id = o.service_option_id
      JOIN services s ON s.id = so.service_id
      WHERE o.scheduled_date BETWEEN ${from}::date AND ${to}::date
      GROUP BY s.id
      ORDER BY orders DESC, s.sort_order, s.name_en`;
  }
}
