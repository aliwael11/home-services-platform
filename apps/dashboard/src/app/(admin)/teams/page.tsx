import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { listCities } from "@/lib/orders/api";
import { CATEGORY_LABELS, localPhone, teamRatingLabel } from "@/lib/orders/format";
import { listTeams } from "@/lib/teams/api";
import type { Team } from "@/lib/teams/types";
import { setTeamActive } from "./actions";
import { TeamForm } from "./team-form";

export const metadata: Metadata = { title: "الفرق الميدانية · التميز" };

/** D5 · US-19: the field teams, their workload, and the add/edit form (`?new` or `?edit={id}`). */
export default async function TeamsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const [teams, cities] = await Promise.all([listTeams(), listCities()]);
  const editing = typeof params.edit === "string" ? teams.find((t) => t.id === params.edit) : undefined;
  if (params.edit !== undefined && !editing) notFound();
  const adding = params.new !== undefined && !editing;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl font-bold">الفرق الميدانية</h1>
        {!adding && !editing && (
          <Link
            href="/teams?new"
            className="rounded-xl bg-primary px-5 py-3 font-semibold text-white hover:bg-primary-light"
          >
            + إضافة فريق
          </Link>
        )}
      </div>

      {(adding || editing) && <TeamForm key={editing?.id ?? "new"} team={editing} cities={cities} />}

      {teams.length === 0 ? (
        <div className="rounded-2xl border border-outline bg-surface p-12 text-center">
          <p className="font-semibold">لا توجد فرق بعد</p>
          <p className="mt-2 text-muted">أضف أول فريق لتتمكن من إسناد الطلبات إليه.</p>
        </div>
      ) : (
        <ul className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {teams.map((t) => (
            <TeamCard key={t.id} team={t} />
          ))}
        </ul>
      )}
    </div>
  );
}

function TeamCard({ team: t }: { team: Team }) {
  return (
    <li
      data-team={t.name}
      className={`flex flex-col rounded-2xl border border-outline bg-surface p-6 ${t.isActive ? "" : "opacity-70"}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold">{t.name}</h2>
          <span className="mt-2 inline-block rounded-full bg-primary-soft px-3 py-0.5 text-sm font-medium text-primary">
            {CATEGORY_LABELS[t.category]}
          </span>
        </div>
        <span
          data-testid="team-state"
          className={`flex items-center gap-1.5 text-sm ${t.isActive ? "text-primary" : "text-muted"}`}
        >
          <span
            aria-hidden
            className={`h-2.5 w-2.5 rounded-full ${t.isActive ? "bg-primary" : "border border-muted"}`}
          />
          {t.isActive ? "نشط" : "متوقف"}
        </span>
      </div>

      <div className="mt-4 flex items-center justify-between text-sm text-muted">
        <span>📍 {t.city.name.ar}</span>
        <span data-testid="team-rating" className={t.averageRating === null ? "" : "font-semibold text-accent"}>
          {teamRatingLabel(t.averageRating, t.ratingCount)}
        </span>
      </div>

      <p data-testid="team-phone" className="mt-2 text-sm text-muted">
        📞 {t.phone ? <bdi dir="ltr">{localPhone(t.phone)}</bdi> : "بدون رقم عمل"}
      </p>

      <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-outline pt-4 text-center">
        <div className="rounded-xl bg-background p-3">
          <dt className="text-sm text-muted">نشطة</dt>
          <dd className="text-xl font-bold">{t.activeOrders}</dd>
        </div>
        <div className="rounded-xl bg-background p-3">
          <dt className="text-sm text-muted">مكتملة</dt>
          <dd className="text-xl font-bold text-primary">{t.completedOrders}</dd>
        </div>
      </dl>

      <div className="mt-4 flex items-center justify-between gap-2">
        <Link href={`/teams?edit=${t.id}`} className="text-sm font-semibold text-primary hover:underline">
          تعديل
        </Link>
        <form action={setTeamActive}>
          <input type="hidden" name="id" value={t.id} />
          <input type="hidden" name="isActive" value={String(!t.isActive)} />
          <button
            type="submit"
            className={`rounded-xl border px-3 py-1.5 text-sm font-medium ${
              t.isActive
                ? "border-outline text-error hover:bg-error-soft"
                : "border-primary text-primary hover:bg-primary-soft"
            }`}
          >
            {t.isActive ? "إيقاف الفريق" : "تفعيل الفريق"}
          </button>
        </form>
      </div>
      {t.isActive && t.activeOrders > 0 && (
        <p className="mt-2 text-xs text-muted">الإيقاف لا يلغي طلباته الحالية؛ يمنع فقط إسناد طلبات جديدة.</p>
      )}
    </li>
  );
}
