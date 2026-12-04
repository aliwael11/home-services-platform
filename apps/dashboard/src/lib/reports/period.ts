/** D6's period, as kept in the URL: `?period=week`, `?period=month` (default) or `?dateFrom&dateTo`. */
export type PeriodKind = "week" | "month" | "custom";

export interface Period {
  kind: PeriodKind;
  dateFrom: string;
  dateTo: string;
  /** Set when custom dates were given but can't be used; the page shows this month instead. */
  error?: string;
}

/** Same limit as the API (a leap year). */
export const MAX_PERIOD_DAYS = 366;

type SearchParams = Record<string, string | string[] | undefined>;

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const DAY_MS = 86_400_000;

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.trim() || undefined;
const utc = (date: string) => Date.parse(`${date}T00:00:00Z`);
const iso = (ms: number) => new Date(ms).toISOString().slice(0, 10);

function isRealDate(s: string | undefined): s is string {
  return !!s && DATE.test(s) && !Number.isNaN(utc(s)) && iso(utc(s)) === s;
}

/** Sunday to Saturday around `today` (the Saudi work week starts on Sunday). */
export function thisWeek(today: string): { dateFrom: string; dateTo: string } {
  const start = utc(today) - new Date(utc(today)).getUTCDay() * DAY_MS;
  return { dateFrom: iso(start), dateTo: iso(start + 6 * DAY_MS) };
}

/** The whole calendar month of `today`. */
export function thisMonth(today: string): { dateFrom: string; dateTo: string } {
  const d = new Date(utc(today));
  const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0));
  return { dateFrom: `${today.slice(0, 7)}-01`, dateTo: iso(last.getTime()) };
}

/** Days in the period, both ends included. */
export const periodDays = (dateFrom: string, dateTo: string) => (utc(dateTo) - utc(dateFrom)) / DAY_MS + 1;

/** Reads the period from the URL; `today` is Riyadh's date. Bad custom dates fall back to this month. */
export function parsePeriod(params: SearchParams, today: string): Period {
  const dateFrom = first(params.dateFrom);
  const dateTo = first(params.dateTo);
  if (dateFrom || dateTo) {
    const error =
      !isRealDate(dateFrom) || !isRealDate(dateTo)
        ? "اختر تاريخ البداية والنهاية."
        : dateTo < dateFrom
          ? "تاريخ النهاية قبل تاريخ البداية."
          : periodDays(dateFrom, dateTo) > MAX_PERIOD_DAYS
            ? `الفترة لا تزيد عن ${MAX_PERIOD_DAYS} يوماً.`
            : undefined;
    if (!error) return { kind: "custom", dateFrom: dateFrom!, dateTo: dateTo! };
    return { kind: "month", ...thisMonth(today), error };
  }
  if (first(params.period) === "week") return { kind: "week", ...thisWeek(today) };
  return { kind: "month", ...thisMonth(today) };
}

const dayMonth = new Intl.DateTimeFormat("ar-u-nu-latn-ca-gregory", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

/** "1 فبراير 2027 – 28 فبراير 2027", or one date when the period is a single day. */
export function periodLabel({ dateFrom, dateTo }: { dateFrom: string; dateTo: string }): string {
  const f = dayMonth.format(new Date(utc(dateFrom)));
  return dateFrom === dateTo ? f : `${f} – ${dayMonth.format(new Date(utc(dateTo)))}`;
}

/** Bar length in percent of the busiest row; a non-empty row gets at least a sliver. */
export function barPercent(value: number, max: number): number {
  if (max <= 0 || value <= 0) return 0;
  return Math.max(2, Math.round((value / max) * 100));
}
