import { Matches } from 'class-validator';

const DATE = /^\d{4}-\d{2}-\d{2}$/;

/** GET /admin/stats (US-22): a service-date period, both ends inclusive. */
export class StatsQuery {
  @Matches(DATE, { message: 'dateFrom must be YYYY-MM-DD' })
  dateFrom!: string;

  @Matches(DATE, { message: 'dateTo must be YYYY-MM-DD' })
  dateTo!: string;
}
