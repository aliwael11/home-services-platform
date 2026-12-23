import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getOrdersSummary, listCities, listOrders } from "@/lib/orders/api";
import { listTeams } from "@/lib/teams/api";
import { teamChoices } from "@/lib/teams/choices";
import type { Team } from "@/lib/teams/types";
import {
  CATEGORY_LABELS,
  customerLabel,
  formatDay,
  formatFullDate,
  formatMoney,
  formatSlot,
  localPhone,
  PAYMENT_LABELS,
  riyadhToday,
  STATUS_LABELS,
} from "@/lib/orders/format";
import {
  canonicalOrdersHref,
  hasFilters,
  ordersHref,
  pageWindow,
  parseFilters,
  type OrderFilters,
} from "@/lib/orders/query";
import { ORDER_STATUSES, SERVICE_CATEGORIES, type AdminOrder, type City, type OrdersSummary } from "@/lib/orders/types";
import { Kpi } from "../kpi";
import { AssignCell, AssignFromTable } from "./assign-from-table";
import { StatusPill } from "./status-pill";

export const metadata: Metadata = { title: "إدارة الطلبات · التميز" };

/** D2 · US-13: every order, filtered and searched through the URL, newest first. */
export default async function OrdersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const clean = canonicalOrdersHref(params);
  if (clean) redirect(clean);
  const filters = parseFilters(params);
  const [orders, cities, teams, summary] = await Promise.all([
    listOrders(filters),
    listCities(),
    listTeams(),
    // The numbers are an extra: if they fail, the table still loads.
    getOrdersSummary().catch(() => null),
  ]);
  const today = riyadhToday();
  const { page, pageSize, totalItems, totalPages } = orders.meta;
  const from = totalItems === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, totalItems);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h1 className="text-3xl font-bold">إدارة الطلبات</h1>
        <p className="text-muted">اليوم: {formatFullDate(today)}</p>
      </div>

      <Summary summary={summary} today={today} />

      <Filters filters={filters} cities={cities} teams={teams} />

      <AssignFromTable>
        <section className="overflow-hidden rounded-2xl border border-outline bg-surface">
          {orders.data.length === 0 ? (
            <div className="p-12 text-center" data-testid="orders-empty">
              <p className="font-semibold">{hasFilters(filters) ? "لا توجد طلبات تطابق البحث" : "لا توجد طلبات بعد"}</p>
              <p className="mt-2 text-muted">
                {hasFilters(filters) ? "جرّب تغيير الفلاتر أو مسحها." : "ستظهر هنا طلبات العملاء عند الحجز من التطبيق."}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1000px] text-start">
                <thead className="bg-background text-sm text-muted">
                  <tr>
                    {[
                      "رقم الطلب",
                      "العميل + جوال",
                      "الخدمة + الخيار",
                      "المدينة + الحي",
                      "الموعد",
                      "المبلغ + الدفع",
                      "الفريق",
                      "الحالة",
                    ].map((h) => (
                      <th
                        key={h}
                        scope="col"
                        className="whitespace-nowrap px-3 py-4 text-start font-medium first:ps-5 last:pe-5"
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {orders.data.map((o) => (
                    <OrderRow key={o.id} order={o} teams={teams} today={today} />
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <footer className="flex flex-wrap items-center justify-between gap-4 border-t border-outline px-5 py-4">
            <p className="text-sm text-muted">
              عرض {from}–{to} من {totalItems} طلب
            </p>
            {totalPages > 1 && <Pagination filters={filters} page={page} totalPages={totalPages} />}
          </footer>
        </section>
      </AssignFromTable>
    </div>
  );
}

const count = new Intl.NumberFormat("en-US");

/** US-26: always for all orders, whatever the filters below show. */
function Summary({ summary: s, today }: { summary: OrdersSummary | null; today: string }) {
  if (!s) {
    return (
      <p role="status" className="rounded-2xl border border-outline bg-surface px-5 py-4 text-sm text-muted">
        تعذّر تحميل الأرقام السريعة. حدّث الصفحة للمحاولة مرة أخرى.
      </p>
    );
  }
  return (
    <ul className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4" aria-label="ملخص الطلبات">
      <Kpi label="طلبات جديدة" value={count.format(s.new)} testId="kpi-new" href={ordersHref({ status: "NEW" })} />
      <Kpi label="قيد التنفيذ" value={count.format(s.inProgress)} testId="kpi-in-progress" />
      <Kpi
        label="مكتملة اليوم"
        value={count.format(s.completedToday)}
        testId="kpi-completed-today"
        href={ordersHref({ status: "COMPLETED", dateFrom: today, dateTo: today })}
      />
      <Kpi label="إيرادات الشهر" value={formatMoney(s.monthRevenue)} testId="kpi-revenue" href="/reports" accent />
    </ul>
  );
}

function OrderRow({ order: o, teams, today }: { order: AdminOrder; teams: Team[]; today: string }) {
  const isNew = o.status === "NEW";
  return (
    <tr
      data-order={o.orderNumber}
      className={`border-t border-outline align-top ${isNew ? "bg-st-new-bg/60" : "hover:bg-background"}`}
    >
      <td className="px-3 py-4 first:ps-5 last:pe-5">
        <Link href={`/orders/${o.id}`} className="whitespace-nowrap font-bold text-primary hover:underline" dir="ltr">
          {o.orderNumber}
        </Link>
      </td>
      <td className="px-3 py-4 first:ps-5 last:pe-5">
        <p className={o.customer.deleted ? "text-muted" : "font-semibold"}>{customerLabel(o.customer)}</p>
        <p dir="ltr" className="text-end text-sm text-muted">
          {localPhone(o.customer.phone)}
        </p>
      </td>
      <td className="min-w-44 px-3 py-4">
        <p>{o.service.serviceName.ar}</p>
        <p className="text-sm text-muted">{o.service.optionLabel.ar}</p>
      </td>
      <td className="min-w-28 px-3 py-4">
        <p>{o.city.name.ar}</p>
        <p className="text-sm text-muted">{o.district}</p>
      </td>
      <td className="whitespace-nowrap px-3 py-4 first:ps-5 last:pe-5">
        <p>{formatDay(o.scheduledDate, today)}</p>
        <p className="text-sm text-muted">{formatSlot(o.timeSlot)}</p>
      </td>
      <td className="whitespace-nowrap px-3 py-4 first:ps-5 last:pe-5">
        <p className="font-semibold">{formatMoney(o.finalPrice ?? o.quotedPrice)}</p>
        <p className="text-sm text-muted">{PAYMENT_LABELS[o.paymentMethod]}</p>
      </td>
      <td className="px-3 py-4 first:ps-5 last:pe-5 text-sm">
        {isNew ? (
          <AssignCell
            orderId={o.id}
            orderNumber={o.orderNumber}
            version={o.version}
            choices={teamChoices(teams, { category: o.service.category, cityId: o.city.id })}
          />
        ) : (
          (o.team?.name ?? <span className="text-muted">لم يُسند</span>)
        )}
      </td>
      <td className="px-3 py-4 first:ps-5 last:pe-5">
        <StatusPill status={o.status} />
      </td>
    </tr>
  );
}

const field =
  "rounded-xl border border-outline bg-background px-3 py-2.5 text-sm focus:border-primary focus:outline-none";

/** A plain GET form: the filters live in the URL, so a filtered view can be bookmarked or shared. */
function Filters({ filters, cities, teams }: { filters: OrderFilters; cities: City[]; teams: Team[] }) {
  return (
    <form action="/orders" className="flex flex-wrap items-end gap-3 rounded-2xl border border-outline bg-surface p-5">
      <label className="flex min-w-64 flex-1 flex-col gap-1 text-sm text-muted">
        بحث
        <input
          name="q"
          type="search"
          defaultValue={filters.q}
          maxLength={50}
          placeholder="رقم الطلب أو رقم الجوال…"
          className={field}
        />
      </label>
      <label className="flex flex-col gap-1 text-sm text-muted">
        الحالة
        <select name="status" defaultValue={filters.status ?? ""} className={field}>
          <option value="">كل الحالات</option>
          {ORDER_STATUSES.map((s) => (
            <option key={s} value={s}>
              {STATUS_LABELS[s]}
            </option>
          ))}
        </select>
      </label>
      <label className="flex flex-col gap-1 text-sm text-muted">
        المدينة
        <select name="cityId" defaultValue={filters.cityId ?? ""} className={field}>
          <option value="">كل مدن عسير</option>
          {cities.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name.ar}
            </option>
          ))}
        </select>
      </label>
      <label className="flex flex-col gap-1 text-sm text-muted">
        القسم
        <select name="category" defaultValue={filters.category ?? ""} className={field}>
          <option value="">كل الأقسام</option>
          {SERVICE_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {CATEGORY_LABELS[c]}
            </option>
          ))}
        </select>
      </label>
      <label className="flex flex-col gap-1 text-sm text-muted">
        الفريق
        <select name="teamId" defaultValue={filters.teamId ?? ""} className={field}>
          <option value="">كل الفرق</option>
          {teams.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
              {t.isActive ? "" : " (متوقف)"}
            </option>
          ))}
        </select>
      </label>
      <label className="flex flex-col gap-1 text-sm text-muted">
        موعد الخدمة من
        <input name="dateFrom" type="date" defaultValue={filters.dateFrom} className={field} />
      </label>
      <label className="flex flex-col gap-1 text-sm text-muted">
        إلى
        <input name="dateTo" type="date" defaultValue={filters.dateTo} className={field} />
      </label>
      <button
        type="submit"
        className="rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary-light"
      >
        تطبيق
      </button>
      {hasFilters(filters) && (
        <Link href="/orders" className="px-2 py-2.5 text-sm font-medium text-muted hover:text-ink">
          مسح الفلاتر
        </Link>
      )}
    </form>
  );
}

function Pagination({ filters, page, totalPages }: { filters: OrderFilters; page: number; totalPages: number }) {
  const box = "grid h-10 min-w-10 place-items-center rounded-xl border px-2 text-sm font-medium";
  return (
    <nav aria-label="الصفحات" className="flex items-center gap-2">
      {pageWindow(page, totalPages).map((p, i) =>
        p === null ? (
          <span key={`gap-${i}`} className="px-1 text-muted">
            …
          </span>
        ) : (
          <Link
            key={p}
            href={ordersHref(filters, { page: p })}
            aria-current={p === page ? "page" : undefined}
            className={`${box} ${p === page ? "border-primary bg-primary text-white" : "border-outline hover:bg-background"}`}
          >
            {p}
          </Link>
        ),
      )}
    </nav>
  );
}
