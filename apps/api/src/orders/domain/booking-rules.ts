/**
 * Booking date and time rules (BR-01, BR-02, PRD Q5). Pure functions: no NestJS, no database.
 *
 * Everything is computed in the business time zone, Asia/Riyadh, never in the server's
 * zone (servers usually run in UTC: 22:30 UTC is already the next day in Riyadh).
 * Dates are `YYYY-MM-DD` strings and times `HH:MM`: wall-clock values in Riyadh.
 */
export const BUSINESS_TIME_ZONE = 'Asia/Riyadh';

export const BOOKING_RULES = {
  /** BR-01: today plus the next 14 days. */
  daysAhead: 14,
  /** BR-02: a slot today must start at least 2 hours from now. */
  minLeadMinutes: 120,
  /** BR-09: orders one customer may have waiting for confirmation (status NEW). */
  maxNewOrders: 5,
} as const;

/** Working hours split into slots. From config, so the business can change it (PRD Q5). */
export interface SlotConfig {
  startHour: number;
  endHour: number;
  slotHours: number;
}

export interface Slot {
  time: string;
  available: boolean;
}

const DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

/** True for a real calendar date in `YYYY-MM-DD` form (rejects 2026-02-30). */
export function isCalendarDate(value: string): boolean {
  const m = DATE.exec(value);
  if (!m) return false;
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  return d.toISOString().slice(0, 10) === value;
}

/** The current date and minutes since midnight in Riyadh. */
export function businessNow(now: Date): { date: string; minutes: number } {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', {
      timeZone: BUSINESS_TIME_ZONE,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    })
      .formatToParts(now)
      .map((p) => [p.type, p.value]),
  );
  return {
    date: `${parts.year}-${parts.month}-${parts.day}`,
    minutes: Number(parts.hour) * 60 + Number(parts.minute),
  };
}

/** First and last day of the calendar month of a `YYYY-MM-DD` date. */
export function monthOf(date: string): { from: string; to: string } {
  const [y, m] = date.split('-').map(Number);
  return {
    from: `${date.slice(0, 7)}-01`,
    to: new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10),
  };
}

/** Calendar arithmetic on `YYYY-MM-DD` (no time zone involved). */
export function addDays(date: string, days: number): string {
  const [y, m, d] = date.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}

/** Slot start times, e.g. 08:00, 10:00 … 18:00 for 8 AM – 8 PM in 2-hour slots. */
export function slotTimes(config: SlotConfig): string[] {
  const times: string[] = [];
  for (
    let h = config.startHour;
    h + config.slotHours <= config.endHour;
    h += config.slotHours
  ) {
    times.push(`${String(h).padStart(2, '0')}:00`);
  }
  return times;
}

/** BR-01: is this date bookable at all? */
export function isDateInWindow(date: string, now: Date): boolean {
  const today = businessNow(now).date;
  // ISO dates compare correctly as strings.
  return date >= today && date <= addDays(today, BOOKING_RULES.daysAhead);
}

/**
 * The slots of a date with their availability (BR-02), or `null` when the date itself
 * is outside the booking window (BR-01).
 */
export function slotsForDate(
  date: string,
  now: Date,
  config: SlotConfig,
): Slot[] | null {
  if (!isCalendarDate(date) || !isDateInWindow(date, now)) return null;
  const current = businessNow(now);
  const earliest =
    date === current.date ? current.minutes + BOOKING_RULES.minLeadMinutes : -1;
  return slotTimes(config).map((time) => {
    const [h, m] = time.split(':').map(Number);
    return { time, available: h * 60 + m >= earliest };
  });
}

/** BR-01 + BR-02 + "is one of the configured slots". */
export function isBookable(
  date: string,
  time: string,
  now: Date,
  config: SlotConfig,
): boolean {
  return (
    slotsForDate(date, now, config)?.some(
      (s) => s.time === time && s.available,
    ) ?? false
  );
}
