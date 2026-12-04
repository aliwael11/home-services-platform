"use client";

import Link from "next/link";
import { useActionState } from "react";
import { CATEGORY_LABELS } from "@/lib/orders/format";
import { SERVICE_CATEGORIES } from "@/lib/orders/types";
import type { AdminService } from "@/lib/services/types";
import { saveService, type ServiceFormState } from "./actions";
import { Field, input, PriceFields } from "./fields";

/** D4 · US-17: add a service with its first option, or edit `service`'s own fields. */
export function ServiceForm({ service, category }: { service?: AdminService; category: string }) {
  const [state, action, pending] = useActionState<ServiceFormState, FormData>(saveService, {
    values: service
      ? {
          category: service.category,
          slug: service.slug,
          nameAr: service.name.ar,
          nameEn: service.name.en,
          descriptionAr: service.description.ar,
          descriptionEn: service.description.en,
          icon: service.icon ?? "",
        }
      : { category },
    attempt: 0,
  });
  const { values: v, errors = {} } = state;
  const title = service ? `تعديل ${service.name.ar}` : "إضافة خدمة";
  const text = (name: keyof typeof errors, label: string, extra: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <Field id={`svc-${name}`} label={label} error={errors[name]}>
      <input
        id={`svc-${name}`}
        name={name}
        defaultValue={v[name] ?? ""}
        aria-invalid={!!errors[name]}
        aria-describedby={errors[name] ? `svc-${name}-error` : undefined}
        className={input}
        {...extra}
      />
    </Field>
  );

  return (
    <form action={action} noValidate aria-label={title} className="rounded-2xl border border-primary bg-surface p-6">
      <h2 className="text-lg font-bold">{title}</h2>
      {service && <input type="hidden" name="id" value={service.id} />}
      <div key={state.attempt} className="mt-4 space-y-4">
        <div className="grid gap-4 md:grid-cols-3">
          <Field
            id="svc-category"
            label="القسم"
            error={errors.category}
            hint={service ? "لا يتغير القسم ما دامت عليها طلبات جارية" : undefined}
          >
            <select id="svc-category" name="category" defaultValue={v.category ?? ""} className={input}>
              <option value="" disabled>
                اختر القسم
              </option>
              {SERVICE_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {CATEGORY_LABELS[c]}
                </option>
              ))}
            </select>
          </Field>
          {text("slug", "المعرّف في الروابط (إنجليزي)", {
            dir: "ltr",
            placeholder: "water-tank-cleaning",
            maxLength: 60,
          })}
          {text("icon", "الأيقونة (اختياري)", { dir: "ltr", placeholder: "water_drop", maxLength: 40 })}
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          {text("nameAr", "الاسم بالعربية", { maxLength: 100 })}
          {text("nameEn", "الاسم بالإنجليزية", { dir: "ltr", maxLength: 100 })}
          <Field id="svc-descriptionAr" label="الوصف بالعربية" error={errors.descriptionAr}>
            <textarea
              id="svc-descriptionAr"
              name="descriptionAr"
              rows={3}
              maxLength={1000}
              defaultValue={v.descriptionAr ?? ""}
              aria-invalid={!!errors.descriptionAr}
              className={input}
            />
          </Field>
          <Field id="svc-descriptionEn" label="الوصف بالإنجليزية" error={errors.descriptionEn}>
            <textarea
              id="svc-descriptionEn"
              name="descriptionEn"
              rows={3}
              maxLength={1000}
              dir="ltr"
              defaultValue={v.descriptionEn ?? ""}
              aria-invalid={!!errors.descriptionEn}
              className={input}
            />
          </Field>
        </div>
        {!service && (
          <fieldset className="rounded-xl border border-outline p-4">
            <legend className="px-2 text-sm font-semibold">الخيار الأول (تضيف الباقي بعد الحفظ)</legend>
            <div className="grid gap-4 md:grid-cols-3">
              {text("labelAr", "اسم الخيار بالعربية", {
                name: "option.labelAr",
                defaultValue: v["option.labelAr"] ?? "",
              })}
              {text("labelEn", "اسم الخيار بالإنجليزية", {
                name: "option.labelEn",
                dir: "ltr",
                defaultValue: v["option.labelEn"] ?? "",
              })}
              <PriceFields
                idPrefix="svc-option"
                namePrefix="option."
                price={v["option.price"] ?? ""}
                inspection={v["option.inspection"] === "on"}
                error={errors.price}
              />
            </div>
          </fieldset>
        )}
      </div>
      {state.error && (
        <p role="alert" className="mt-4 rounded-lg bg-error-soft px-4 py-3 text-sm text-error">
          {state.error}
        </p>
      )}
      <div className="mt-5 flex items-center gap-3">
        <button
          type="submit"
          disabled={pending}
          className="rounded-xl bg-primary px-6 py-2.5 font-semibold text-white transition hover:bg-primary-light disabled:opacity-60"
        >
          {pending ? "جارٍ الحفظ…" : service ? "حفظ التعديلات" : "إضافة الخدمة"}
        </button>
        <Link
          href={`/services?category=${service?.category ?? category}`}
          className="px-3 py-2.5 text-sm font-medium text-muted hover:text-ink"
        >
          إغلاق
        </Link>
      </div>
    </form>
  );
}
