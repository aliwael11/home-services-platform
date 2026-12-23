"use client";

import Link from "next/link";
import { useActionState } from "react";
import { CATEGORY_LABELS, localPhone } from "@/lib/orders/format";
import { SERVICE_CATEGORIES, type City } from "@/lib/orders/types";
import type { Team } from "@/lib/teams/types";
import { saveTeam, type TeamFormState } from "./actions";

const field =
  "w-full rounded-xl border border-outline bg-background px-4 py-2.5 outline-none transition focus:border-primary focus:ring-2 focus:ring-primary-soft aria-invalid:border-error";

/** Add a team, or edit `team` when given. */
export function TeamForm({ team, cities }: { team?: Team; cities: City[] }) {
  const [state, action, pending] = useActionState<TeamFormState, FormData>(saveTeam, {
    values: {
      name: team?.name ?? "",
      category: team?.category ?? "",
      cityId: team?.city.id ?? "",
      phone: team?.phone ? localPhone(team.phone) : "",
    },
    attempt: 0,
  });
  const { values, errors = {} } = state;
  const busy = !!team && team.activeOrders > 0;

  return (
    <form
      action={action}
      noValidate
      aria-label={team ? `تعديل ${team.name}` : "إضافة فريق"}
      className="rounded-2xl border border-primary bg-surface p-6"
    >
      <h2 className="text-lg font-bold">{team ? `تعديل ${team.name}` : "إضافة فريق"}</h2>
      {team && <input type="hidden" name="id" value={team.id} />}
      <div key={state.attempt} className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <Field label="اسم الفريق" name="name" error={errors.name}>
          <input
            id="team-name"
            name="name"
            defaultValue={values.name}
            maxLength={100}
            aria-invalid={!!errors.name}
            aria-describedby={errors.name ? "team-name-error" : undefined}
            className={field}
          />
        </Field>
        <Field
          label="القسم"
          name="category"
          error={errors.category}
          hint={busy ? "لديه طلبات جارية: لا يمكن تغيير القسم الآن" : undefined}
        >
          <select
            id="team-category"
            name="category"
            defaultValue={values.category}
            aria-invalid={!!errors.category}
            aria-describedby={errors.category ? "team-category-error" : undefined}
            className={field}
          >
            <option value="" disabled>
              اختر القسم
            </option>
            {SERVICE_CATEGORIES.map((c) => (
              <option key={c} value={c} disabled={busy && c !== team?.category}>
                {CATEGORY_LABELS[c]}
              </option>
            ))}
          </select>
        </Field>
        <Field label="المدينة" name="cityId" error={errors.cityId}>
          <select
            id="team-cityId"
            name="cityId"
            defaultValue={values.cityId}
            aria-invalid={!!errors.cityId}
            aria-describedby={errors.cityId ? "team-cityId-error" : undefined}
            className={field}
          >
            <option value="" disabled>
              اختر المدينة
            </option>
            {cities.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name.ar}
              </option>
            ))}
          </select>
        </Field>
        <Field
          label="رقم العمل (اختياري)"
          name="phone"
          error={errors.phone}
          hint="يظهر للعميل أثناء تنفيذ طلبه. لا تكتب رقماً شخصياً."
        >
          <input
            id="team-phone"
            name="phone"
            type="tel"
            dir="ltr"
            defaultValue={values.phone}
            maxLength={20}
            placeholder="05XXXXXXXX"
            aria-invalid={!!errors.phone}
            aria-describedby={errors.phone ? "team-phone-error" : "team-phone-hint"}
            className={`${field} text-right`}
          />
        </Field>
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
          {pending ? "جارٍ الحفظ…" : team ? "حفظ التعديلات" : "إضافة الفريق"}
        </button>
        <Link href="/teams" className="px-3 py-2.5 text-sm font-medium text-muted hover:text-ink">
          إلغاء
        </Link>
      </div>
    </form>
  );
}

function Field({
  label,
  name,
  error,
  hint,
  children,
}: {
  label: string;
  name: string;
  error?: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={`team-${name}`} className="block text-sm font-medium">
        {label}
      </label>
      {children}
      {error ? (
        <p id={`team-${name}-error`} className="text-sm text-error">
          {error}
        </p>
      ) : (
        hint && (
          <p id={`team-${name}-hint`} className="text-xs text-muted">
            {hint}
          </p>
        )
      )}
    </div>
  );
}
