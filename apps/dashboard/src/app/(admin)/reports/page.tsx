import type { Metadata } from "next";
import Link from "next/link";
import { formatMoney, riyadhToday } from "@/lib/orders/format";
import { ordersHref } from "@/lib/orders/query";
import { getStats } from "@/lib/reports/api";
import { barPercent, parsePeriod, periodLabel, type Period, type PeriodKind } from "@/lib/reports/period";

export const metadata: Metadata = { title: "التقارير · التميز" };

const count = new Intl.NumberFormat("en-US");

/** D6 · US-22: key numbers and breakdowns for a period of service dates. */
export default async function ReportsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const period = parsePeriod(await searchParams, riyadhToday());
  const stats = await getStats(period);
  const { totals } = stats;
  const total = totals.new + totals.inProgress + totals.completed + totals.cancelled;
  const range = { dateFrom: period.dateFrom, dateTo: period.dateTo };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">التقارير والإحصائيات</h1>
          <p className="mt-2 text-muted" data-testid="period-label">
            {periodLabel(period)}
          </p>
        </div>
        <PeriodPicker period={period} />
      </div>

      {period.error && (
        <p role="alert" className="rounded-xl bg-st-cancelled-bg px-4 py-3 text-sm text-st-cancelled">
          {period.error} نعرض هذا الشهر بدلاً منها.
        </p>
      )}

      <ul className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label="طلبات جديدة" value={count.format(totals.new)} testId="kpi-new" />
        <Kpi label="قيد التنفيذ" value={count.format(totals.inProgress)} testId="kpi-in-progress" />
        <Kpi label="مكتملة" value={count.format(totals.completed)} testId="kpi-completed" />
        <Kpi label="الإيرادات" value={formatMoney(totals.revenue)} testId="kpi-revenue" accent />
      </ul>
      <p className="text-sm text-muted">
        إجمالي الطلبات {count.format(total)}، منها {count.format(totals.cancelled)} ملغية. الأرقام حسب موعد الخدمة،
        والإيرادات من الطلبات المكتملة بالسعر النهائي (أو السعر المعروض إن لم يُحدَّد).{" "}
        <Link href={ordersHref({}, range)} className="font-medium text-primary hover:underline">
          عرض طلبات الفترة
        </Link>
      </p>

      {total === 0 ? (
        <div className="rounded-2xl border border-outline bg-surface p-12 text-center">
          <p className="font-semibold">لا توجد طلبات في هذه الفترة</p>
          <p className="mt-2 text-muted">جرّب فترة أخرى.</p>
        </div>
      ) : (
        <div className="grid gap-5 xl:grid-cols-2">
          <Breakdown
            title="الطلبات حسب المدينة"
            testId="by-city"
            rows={stats.byCity.map((r) => ({
              key: r.city.id,
              label: r.city.name.ar,
              orders: r.orders,
              href: ordersHref({}, { ...range, cityId: r.city.id }),
            }))}
          />
          <Breakdown
            title="الطلبات حسب الخدمة"
            testId="by-service"
            rows={stats.byService.map((r) => ({ key: r.serviceId, label: r.name.ar, orders: r.orders }))}
          />
        </div>
      )}
    </div>
  );
}

const PRESETS: { kind: Exclude<PeriodKind, "custom">; label: string; href: string }[] = [
  { kind: "week", label: "هذا الأسبوع", href: "/reports?period=week" },
  { kind: "month", label: "هذا الشهر", href: "/reports" },
];

const field =
  "rounded-xl border border-outline bg-background px-3 py-2 text-sm focus:border-primary focus:outline-none";

/** Two presets as links, and a plain GET form for a custom range, so every view has its own URL. */
function PeriodPicker({ period }: { period: Period }) {
  return (
    <div className="flex flex-wrap items-end gap-3">
      <nav aria-label="الفترة" className="flex gap-2">
        {PRESETS.map((p) => {
          const current = !period.error && period.kind === p.kind;
          return (
            <Link
              key={p.kind}
              href={p.href}
              aria-current={current ? "page" : undefined}
              className={`rounded-xl border px-4 py-2 text-sm font-medium ${
                current
                  ? "border-primary bg-primary-soft text-primary"
                  : "border-outline bg-surface hover:bg-background"
              }`}
            >
              {p.label}
            </Link>
          );
        })}
      </nav>
      <form action="/reports" className="flex flex-wrap items-end gap-2">
        <label className="flex flex-col gap-1 text-sm text-muted">
          من
          <input name="dateFrom" type="date" required defaultValue={period.dateFrom} className={field} />
        </label>
        <label className="flex flex-col gap-1 text-sm text-muted">
          إلى
          <input name="dateTo" type="date" required defaultValue={period.dateTo} className={field} />
        </label>
        <button
          type="submit"
          className={`rounded-xl px-4 py-2 text-sm font-semibold ${
            period.kind === "custom" ? "bg-primary text-white" : "border border-primary text-primary"
          } hover:bg-primary-light hover:text-white`}
        >
          تطبيق
        </button>
      </form>
    </div>
  );
}

function Kpi({ label, value, testId, accent }: { label: string; value: string; testId: string; accent?: boolean }) {
  return (
    <li className="rounded-2xl border border-outline bg-surface p-6" data-testid={testId}>
      <p className="text-muted">{label}</p>
      <p className={`mt-3 text-3xl font-bold ${accent ? "text-primary" : ""}`}>{value}</p>
    </li>
  );
}

interface Row {
  key: string;
  label: string;
  orders: number;
  href?: string;
}

/** A ranked list with bars sized against the busiest row (the API sends them busiest first). */
function Breakdown({ title, rows, testId }: { title: string; rows: Row[]; testId: string }) {
  const max = rows[0]?.orders ?? 0;
  return (
    <section className="rounded-2xl border border-outline bg-surface p-6" data-testid={testId}>
      <h2 className="text-lg font-bold">{title}</h2>
      <ol className="mt-5 space-y-4">
        {rows.map((r) => (
          <li key={r.key} className="grid grid-cols-[minmax(7rem,12rem)_1fr_3rem] items-center gap-4">
            {r.href ? (
              <Link href={r.href} className="truncate hover:text-primary hover:underline">
                {r.label}
              </Link>
            ) : (
              <span className="truncate">{r.label}</span>
            )}
            <span className="h-3 overflow-hidden rounded-full bg-background" aria-hidden>
              <span
                className="block h-full rounded-full bg-primary"
                style={{ width: `${barPercent(r.orders, max)}%` }}
              />
            </span>
            <span className="text-start font-semibold tabular-nums" data-testid="row-orders">
              {count.format(r.orders)}
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}
