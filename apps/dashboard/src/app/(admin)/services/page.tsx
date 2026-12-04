import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CATEGORY_LABELS, formatMoney } from "@/lib/orders/format";
import { SERVICE_CATEGORIES, type ServiceCategory } from "@/lib/orders/types";
import { listServices } from "@/lib/services/api";
import type { AdminService } from "@/lib/services/types";
import { setServiceVisible } from "./actions";
import { DeleteService } from "./delete-service";
import { OptionForm } from "./option-form";
import { ServiceForm } from "./service-form";

export const metadata: Metadata = { title: "الخدمات والأسعار · التميز" };

type Params = Record<string, string | string[] | undefined>;

const isCategory = (c: unknown): c is ServiceCategory => SERVICE_CATEGORIES.includes(c as ServiceCategory);

/** D4 · US-17 / US-18: services by category tab (`?category=`), add (`?new`) and edit (`?edit={id}`). */
export default async function ServicesPage({ searchParams }: { searchParams: Promise<Params> }) {
  const params = await searchParams;
  const services = await listServices();
  const editing = typeof params.edit === "string" ? services.find((s) => s.id === params.edit) : undefined;
  if (params.edit !== undefined && !editing) notFound();
  const category: ServiceCategory = editing?.category ?? (isCategory(params.category) ? params.category : "CLEANING");
  const adding = params.new !== undefined && !editing;
  const shown = services.filter((s) => s.category === category);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl font-bold">الخدمات والأسعار</h1>
        {!adding && !editing && (
          <Link
            href={`/services?category=${category}&new`}
            className="rounded-xl bg-primary px-5 py-3 font-semibold text-white hover:bg-primary-light"
          >
            + إضافة خدمة
          </Link>
        )}
      </div>

      <nav aria-label="الأقسام" className="flex flex-wrap gap-2">
        {SERVICE_CATEGORIES.map((c) => (
          <Link
            key={c}
            href={`/services?category=${c}`}
            aria-current={c === category ? "page" : undefined}
            className={`rounded-full border px-5 py-2 font-medium ${
              c === category ? "border-primary bg-primary text-white" : "border-outline bg-surface hover:bg-background"
            }`}
          >
            {CATEGORY_LABELS[c]}{" "}
            <span className="text-sm opacity-75">({services.filter((s) => s.category === c).length})</span>
          </Link>
        ))}
      </nav>

      {adding && <ServiceForm key="new" category={category} />}
      {editing && <EditService service={editing} />}

      {shown.length === 0 ? (
        <div className="rounded-2xl border border-outline bg-surface p-12 text-center">
          <p className="font-semibold">لا توجد خدمات في هذا القسم</p>
          <p className="mt-2 text-muted">أضف خدمة ليتمكن العملاء من حجزها.</p>
        </div>
      ) : (
        <ul className="divide-y divide-outline rounded-2xl border border-outline bg-surface">
          {shown.map((s) => (
            <ServiceRow key={s.id} service={s} current={s.id === editing?.id} />
          ))}
        </ul>
      )}
    </div>
  );
}

function ServiceRow({ service: s, current }: { service: AdminService; current: boolean }) {
  return (
    <li
      data-service={s.slug}
      className={`flex flex-wrap items-center gap-4 p-5 ${s.isVisible ? "" : "bg-background"} ${current ? "ring-2 ring-primary ring-inset" : ""}`}
    >
      <div
        aria-hidden
        className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-primary-soft text-lg font-bold text-primary"
      >
        {s.name.ar.charAt(0)}
      </div>
      <div className="min-w-48 flex-1">
        <p className={`font-bold ${s.isVisible ? "" : "text-muted"}`}>{s.name.ar}</p>
        <p className="text-sm text-muted">
          <bdi>{s.name.en}</bdi> · {s.orderCount} طلب
        </p>
      </div>
      <ul className="flex flex-[2] flex-wrap gap-2" aria-label="الخيارات والأسعار">
        {s.options.map((o) => (
          <li
            key={o.id}
            className={`rounded-full border px-3 py-1 text-sm ${o.price ? "border-outline" : "border-primary-soft bg-primary-soft text-primary"}`}
          >
            {o.label.ar}: <span className="font-semibold">{o.price ? formatMoney(o.price) : "بعد المعاينة"}</span>
          </li>
        ))}
      </ul>
      <form action={setServiceVisible}>
        <input type="hidden" name="id" value={s.id} />
        <input type="hidden" name="isVisible" value={String(!s.isVisible)} />
        <button
          type="submit"
          role="switch"
          aria-checked={s.isVisible}
          aria-label={`${s.isVisible ? "إخفاء" : "إظهار"} ${s.name.ar}`}
          title={s.isVisible ? "ظاهرة للعملاء — اضغط للإخفاء" : "مخفية عن العملاء — اضغط للإظهار"}
          data-testid="visibility"
          className={`flex items-center gap-2 rounded-xl border px-3 py-1.5 text-sm font-medium ${
            s.isVisible
              ? "border-primary-soft text-primary hover:bg-primary-soft"
              : "border-outline text-muted hover:bg-surface"
          }`}
        >
          <span
            aria-hidden
            className={`h-2.5 w-2.5 rounded-full ${s.isVisible ? "bg-primary" : "border border-muted"}`}
          />
          {s.isVisible ? "ظاهرة" : "مخفية"}
        </button>
      </form>
      <Link
        href={`/services?edit=${s.id}`}
        className="rounded-xl border border-outline px-4 py-1.5 text-sm font-semibold hover:bg-background"
      >
        تعديل
      </Link>
    </li>
  );
}

/** The service's own fields, then its options, then delete. */
function EditService({ service }: { service: AdminService }) {
  return (
    <div className="space-y-4">
      <ServiceForm key={service.id} service={service} category={service.category} />
      <section className="space-y-3 rounded-2xl border border-outline bg-surface p-6" aria-label="الخيارات">
        <h2 className="text-lg font-bold">الخيارات والأسعار</h2>
        <p className="text-sm text-muted">
          الأسعار شاملة الضريبة. تغيير السعر لا يغيّر الطلبات السابقة. «بعد المعاينة» يعني أن المشرف يحدد السعر النهائي
          في صفحة الطلب.
        </p>
        {service.options.map((o) => (
          <OptionForm key={o.id} serviceId={service.id} option={o} />
        ))}
        <OptionForm key={`new-${service.options.length}`} serviceId={service.id} />
      </section>
      <DeleteService id={service.id} category={service.category} name={service.name.ar} />
    </div>
  );
}
