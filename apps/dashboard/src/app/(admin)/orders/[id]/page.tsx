import type { Metadata } from "next";
import Link from "next/link";
import { getOrder } from "@/lib/orders/api";
import { teamChoices } from "@/lib/teams/choices";
import { listTeams } from "@/lib/teams/api";
import {
  actorLabel,
  CATEGORY_LABELS,
  customerLabel,
  formatMoment,
  formatMoney,
  formatVisit,
  PAYMENT_LABELS,
  PAYMENT_STATUS_LABELS,
  riyadhToday,
  starsLabel,
  STATUS_LABELS,
  vatBreakdown,
  whatsappUrl,
} from "@/lib/orders/format";
import type { AdminOrderDetail } from "@/lib/orders/types";
import type { Team } from "@/lib/teams/types";
import { StatusPill } from "../status-pill";
import { isOpen, statusActions } from "@/lib/orders/status-actions";
import { AssignTeamForm } from "./assign-team-form";
import { FinalPriceForm } from "./final-price-form";
import { StatusActionsForm } from "./status-actions-form";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const order = await getOrder((await params).id);
  return { title: `${order.orderNumber} · التميز` };
}

/** D3 · US-16: everything about one order, to answer a customer's call. */
export default async function OrderDetailsPage({ params }: Props) {
  const order = await getOrder((await params).id);
  const today = riyadhToday();
  // A team can be chosen while the order is NEW (to confirm it) or CONFIRMED (to change team).
  const canAssign = order.status === "NEW" || order.status === "CONFIRMED";
  const teams = canAssign ? await listTeams({ category: order.service.category, active: true }) : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-4">
        <Link
          href="/orders"
          aria-label="رجوع إلى الطلبات"
          className="grid h-11 w-11 place-items-center rounded-xl border border-outline bg-surface text-xl hover:bg-background"
        >
          →
        </Link>
        <h1 className="text-3xl font-bold">
          تفاصيل الطلب <span dir="ltr">{order.orderNumber}</span>
        </h1>
        <StatusPill status={order.status} />
        <p className="ms-auto text-sm text-muted">أُنشئ {formatMoment(order.createdAt, today)}</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
        <div className="space-y-6">
          <CustomerCard order={order} />
          <AddressCard order={order} />
          <ServiceCard order={order} today={today} />
        </div>
        <div className="space-y-6">
          <ActionsCard order={order} teams={teams} canAssign={canAssign} />
          {order.status === "COMPLETED" && <RatingCard order={order} today={today} />}
          <HistoryCard order={order} today={today} />
        </div>
      </div>
    </div>
  );
}

function Card({ title, children, aside }: { title?: string; children: React.ReactNode; aside?: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-outline bg-surface p-6">
      {title && (
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-lg font-bold">{title}</h2>
          {aside}
        </div>
      )}
      {children}
    </section>
  );
}

function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="mt-1 font-semibold">{children}</dd>
    </div>
  );
}

function CustomerCard({ order }: { order: AdminOrderDetail }) {
  const { customer } = order;
  return (
    <Card>
      <div className="flex flex-wrap items-center gap-4">
        <div className="grid h-14 w-14 place-items-center rounded-full bg-primary-soft text-xl font-bold text-primary">
          {(customer.fullName ?? "ع").charAt(0)}
        </div>
        <div className="flex-1">
          <p className="text-lg font-bold">{customerLabel(customer)}</p>
          {customer.deleted ? (
            <p className="text-muted">حذف العميل حسابه، وحُذف معه اسمه ورقمه وعنوانه.</p>
          ) : (
            <p dir="ltr" className="text-end text-muted" data-testid="customer-phone">
              {customer.phone}
            </p>
          )}
        </div>
        {!customer.deleted && (
          <div className="flex gap-2">
            <a
              href={`tel:${customer.phone}`}
              className="rounded-xl bg-primary-soft px-4 py-2 text-sm font-semibold text-primary hover:bg-primary hover:text-white"
            >
              اتصال
            </a>
            <a
              href={whatsappUrl(customer.phone)}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-xl border border-outline px-4 py-2 text-sm font-semibold hover:bg-background"
            >
              واتساب
            </a>
          </div>
        )}
      </div>
    </Card>
  );
}

function AddressCard({ order }: { order: AdminOrderDetail }) {
  const hasPin = order.latitude !== null && order.longitude !== null;
  return (
    <Card title="العنوان والموقع" aside={<p>{[order.city.name.ar, order.district].filter(Boolean).join(" — ")}</p>}>
      <dl className="grid gap-4 sm:grid-cols-2">
        <Fact label="تفاصيل العنوان">{order.addressDetails ?? "—"}</Fact>
        <Fact label="ملاحظات العميل">{order.notes ?? "لا توجد ملاحظات"}</Fact>
      </dl>
      <div className="mt-4 rounded-xl bg-primary-soft p-4 text-sm">
        {hasPin ? (
          <a
            href={`https://www.google.com/maps?q=${order.latitude},${order.longitude}`}
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-primary hover:underline"
          >
            📍 فتح موقع العميل على الخريطة
          </a>
        ) : (
          <p className="text-muted">
            {order.customer.deleted
              ? "حُذف العنوان مع حساب العميل."
              : "لم يحدد العميل موقعاً على الخريطة؛ اعتمد على المدينة والحي."}
          </p>
        )}
      </div>
    </Card>
  );
}

function ServiceCard({ order, today }: { order: AdminOrderDetail; today: string }) {
  const price = order.finalPrice ?? order.quotedPrice;
  const vat = price && vatBreakdown(price.amount);
  return (
    <Card title="تفاصيل الخدمة والدفع">
      <dl className="grid gap-5 border-t border-outline pt-5 sm:grid-cols-2">
        <Fact label="الخدمة والخيار">
          {order.service.serviceName.ar} — {order.service.optionLabel.ar}
        </Fact>
        <Fact label="القسم">{CATEGORY_LABELS[order.service.category]}</Fact>
        <Fact label="موعد الخدمة">{formatVisit(order.scheduledDate, order.timeSlot, today)}</Fact>
        <Fact label="طريقة الدفع">
          {PAYMENT_LABELS[order.paymentMethod]} · {PAYMENT_STATUS_LABELS[order.paymentStatus]}
        </Fact>
        {vat && (
          <Fact label="السعر + الضريبة (15%)">
            {formatMoney({ amount: vat.base, currency: "SAR" })} + {formatMoney({ amount: vat.vat, currency: "SAR" })}
          </Fact>
        )}
        <Fact label={order.finalPrice ? "الإجمالي النهائي" : "الإجمالي المتوقع"}>
          <span className="text-2xl font-bold text-primary" data-testid="order-total">
            {formatMoney(price)}
          </span>
        </Fact>
      </dl>
    </Card>
  );
}

/** US-14 team assignment, US-15 status buttons and the final price (BR-07). */
function ActionsCard({ order, teams, canAssign }: { order: AdminOrderDetail; teams: Team[]; canAssign: boolean }) {
  return (
    <Card title="الفريق والخطوة التالية">
      <dl className="space-y-4">
        <Fact label="الفريق">
          <span data-testid="order-team">
            {order.team?.name ?? <span className="font-normal text-muted">لم يُسند لفريق بعد</span>}
          </span>
        </Fact>
        {canAssign && (
          <AssignTeamForm
            orderId={order.id}
            version={order.version}
            isNew={order.status === "NEW"}
            currentTeamId={order.team?.id ?? null}
            choices={teamChoices(teams, {
              category: order.service.category,
              cityId: order.city.id,
            })}
          />
        )}
        {order.quotedPrice === null && isOpen(order.status) && (
          <FinalPriceForm
            key={`price-${order.version}`}
            orderId={order.id}
            version={order.version}
            finalPrice={order.finalPrice}
          />
        )}
        <div>
          <dt className="mb-2 text-sm text-muted">الخطوة التالية</dt>
          <dd>
            {isOpen(order.status) ? (
              <StatusActionsForm
                key={`status-${order.version}`}
                orderId={order.id}
                version={order.version}
                actions={statusActions(order)}
              />
            ) : (
              <span className="text-muted" data-testid="order-closed">
                لا شيء؛ الطلب {STATUS_LABELS[order.status]}.
              </span>
            )}
          </dd>
        </div>
        {order.cancellationReason && <Fact label="سبب الإلغاء">{order.cancellationReason}</Fact>}
      </dl>
    </Card>
  );
}

/** US-21: the customer's rating, once the order is completed. */
function RatingCard({ order, today }: { order: AdminOrderDetail; today: string }) {
  const { rating } = order;
  return (
    <Card
      title="تقييم العميل"
      aside={rating && <p className="text-sm text-muted">{formatMoment(rating.createdAt, today)}</p>}
    >
      {rating ? (
        <div data-testid="order-rating">
          <p className="text-2xl tracking-wider" role="img" aria-label={starsLabel(rating.stars)}>
            <span className="text-accent">{"★".repeat(rating.stars)}</span>
            <span className="text-outline">{"★".repeat(5 - rating.stars)}</span>
          </p>
          {rating.comment ? (
            <p className="mt-3 whitespace-pre-line">{rating.comment}</p>
          ) : (
            <p className="mt-3 text-sm text-muted">بدون تعليق</p>
          )}
        </div>
      ) : (
        <p data-testid="order-rating" className="text-sm text-muted">
          لم يقيّم العميل الطلب بعد.
        </p>
      )}
    </Card>
  );
}

function HistoryCard({ order, today }: { order: AdminOrderDetail; today: string }) {
  // Newest first, as in the design.
  const entries = [...order.history].reverse();
  return (
    <Card title="سجل الحالات">
      <ol className="space-y-5" data-testid="status-history">
        {entries.map((h, i) => (
          <li key={`${h.changedAt}-${h.toStatus}`} className="flex gap-3">
            <span
              aria-hidden
              className={`mt-1.5 h-3 w-3 shrink-0 rounded-full ${i === 0 ? "bg-primary ring-4 ring-primary-soft" : "bg-outline"}`}
            />
            <div>
              <p className="font-semibold">{STATUS_LABELS[h.toStatus]}</p>
              <p className="text-sm text-muted">
                {actorLabel(h.changedBy)} • {formatMoment(h.changedAt, today)}
              </p>
              {h.reason && <p className="mt-1 text-sm">السبب: {h.reason}</p>}
            </div>
          </li>
        ))}
      </ol>
    </Card>
  );
}
