"use client";

import { useActionState } from "react";
import { priceInputValue } from "@/lib/services/form";
import type { ServiceOption } from "@/lib/services/types";
import { type OptionFormState, saveOption } from "./actions";
import { Field, input, PriceFields } from "./fields";

/** D4 · US-17: edit or delete one option, or add one when `option` is not given. */
export function OptionForm({ serviceId, option }: { serviceId: string; option?: ServiceOption }) {
  const initial: OptionFormState = {
    values: option
      ? {
          labelAr: option.label.ar,
          labelEn: option.label.en,
          price: priceInputValue(option.price?.amount ?? null),
          inspection: option.price === null ? "on" : "",
        }
      : {},
    attempt: 0,
  };
  const [state, action, pending] = useActionState(saveOption, initial);
  const { values: v, errors = {}, error } = state;
  const id = option ? `opt-${option.id}` : "opt-new";

  return (
    <form
      action={action}
      noValidate
      aria-label={option ? `خيار ${option.label.ar}` : "إضافة خيار"}
      className={`rounded-xl border p-4 ${option ? "border-outline" : "border-dashed border-primary"}`}
    >
      <input type="hidden" name="serviceId" value={serviceId} />
      {option && <input type="hidden" name="optionId" value={option.id} />}
      <div key={state.attempt} className="grid items-start gap-3 md:grid-cols-[1fr_1fr_1.3fr_auto]">
        <Field id={`${id}-labelAr`} label="الاسم بالعربية" error={errors.labelAr}>
          <input
            id={`${id}-labelAr`}
            name="labelAr"
            defaultValue={v.labelAr ?? ""}
            maxLength={100}
            aria-invalid={!!errors.labelAr}
            className={input}
          />
        </Field>
        <Field id={`${id}-labelEn`} label="الاسم بالإنجليزية" error={errors.labelEn}>
          <input
            id={`${id}-labelEn`}
            name="labelEn"
            dir="ltr"
            defaultValue={v.labelEn ?? ""}
            maxLength={100}
            aria-invalid={!!errors.labelEn}
            className={input}
          />
        </Field>
        <PriceFields idPrefix={id} price={v.price ?? ""} inspection={v.inspection === "on"} error={errors.price} />
        <div className="flex gap-2 md:pt-7">
          <button
            type="submit"
            disabled={pending}
            className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-light disabled:opacity-60"
          >
            {pending ? "…" : option ? "حفظ" : "إضافة"}
          </button>
          {option && (
            <button
              type="submit"
              name="intent"
              value="delete"
              disabled={pending}
              className="rounded-xl border border-outline px-3 py-2.5 text-sm font-semibold text-error hover:bg-error-soft disabled:opacity-60"
            >
              حذف
            </button>
          )}
        </div>
      </div>
      {error && (
        <p role="alert" className="mt-3 rounded-lg bg-error-soft px-3 py-2 text-sm text-error">
          {error}
        </p>
      )}
      {state.saved && !error && (
        <p role="status" className="mt-3 text-sm text-primary">
          {option ? "تم الحفظ. السعر الجديد يُطبَّق على الطلبات الجديدة فقط." : "تمت إضافة الخيار."}
        </p>
      )}
    </form>
  );
}
