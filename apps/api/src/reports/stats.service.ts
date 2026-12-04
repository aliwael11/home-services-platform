import { Injectable } from '@nestjs/common';
import type { CityResponse, LocalizedText } from '../catalog/catalog.responses';
import { ValidationFailedError } from '../common/errors/app-error';
import { isCalendarDate } from '../orders/domain/booking-rules';
import type { StatsQuery } from './dto/stats.query';
import { StatsRepository } from './stats.repository';

/** Longest period: a year (a leap year has 366 days). */
export const MAX_PERIOD_DAYS = 366;

/** OpenAPI `Stats`. */
export interface StatsResponse {
  period: { dateFrom: string; dateTo: string };
  totals: {
    new: number;
    inProgress: number;
    completed: number;
    cancelled: number;
    revenue: { amount: number; currency: 'SAR' };
  };
  byCity: { city: CityResponse; orders: number }[];
  byService: { serviceId: string; name: LocalizedText; orders: number }[];
}

@Injectable()
export class StatsService {
  constructor(private readonly repo: StatsRepository) {}

  async get(q: StatsQuery): Promise<StatsResponse> {
    checkPeriod(q);
    const [totals, byCity, byService] = await Promise.all([
      this.repo.totals(q.dateFrom, q.dateTo),
      this.repo.byCity(q.dateFrom, q.dateTo),
      this.repo.byService(q.dateFrom, q.dateTo),
    ]);
    return {
      period: { dateFrom: q.dateFrom, dateTo: q.dateTo },
      totals: {
        new: totals.new,
        inProgress: totals.inProgress,
        completed: totals.completed,
        cancelled: totals.cancelled,
        revenue: { amount: totals.revenue, currency: 'SAR' },
      },
      byCity: byCity.map((c) => ({
        city: { id: c.id, name: { ar: c.nameAr, en: c.nameEn } },
        orders: c.orders,
      })),
      byService: byService.map((s) => ({
        serviceId: s.id,
        name: { ar: s.nameAr, en: s.nameEn },
        orders: s.orders,
      })),
    };
  }
}

/** Real dates, in order, at most [MAX_PERIOD_DAYS] days. */
export function checkPeriod({ dateFrom, dateTo }: StatsQuery): void {
  for (const [field, value] of [
    ['dateFrom', dateFrom],
    ['dateTo', dateTo],
  ] as const) {
    if (!isCalendarDate(value)) {
      throw new ValidationFailedError([{ field, code: 'INVALID_DATE' }]);
    }
  }
  if (dateFrom > dateTo) {
    throw new ValidationFailedError([
      {
        field: 'dateTo',
        code: 'BEFORE_DATE_FROM',
        message: 'dateTo must be on or after dateFrom',
      },
    ]);
  }
  const days = (Date.parse(dateTo) - Date.parse(dateFrom)) / 86_400_000 + 1;
  if (days > MAX_PERIOD_DAYS) {
    throw new ValidationFailedError([
      {
        field: 'dateTo',
        code: 'PERIOD_TOO_LONG',
        message: `The period can be at most ${MAX_PERIOD_DAYS} days`,
      },
    ]);
  }
}
