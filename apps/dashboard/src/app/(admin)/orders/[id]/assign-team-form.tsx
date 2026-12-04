"use client";

import { useRouter } from "next/navigation";
import { useActionState } from "react";
import type { TeamChoice } from "@/lib/teams/choices";
import { assignTeamAction, type AssignState } from "./actions";

/** D3 · US-14: the team dropdown. A NEW order is confirmed by assigning it. */
export function AssignTeamForm({
  orderId,
  version,
  isNew,
  currentTeamId,
  choices,
}: {
  orderId: string;
  version: number;
  isNew: boolean;
  currentTeamId: string | null;
  choices: TeamChoice[];
}) {
  const [state, action, pending] = useActionState<AssignState, FormData>(assignTeamAction, {});
  const router = useRouter();

  if (choices.length === 0) {
    return (
      <p className="rounded-lg bg-background px-4 py-3 text-sm text-muted" data-testid="no-teams">
        لا يوجد فريق نشط لهذا القسم. أضف فريقاً أو فعّل فريقاً من صفحة الفرق.
      </p>
    );
  }

  return (
    <form action={action} className="space-y-3" aria-label="إسناد الطلب لفريق">
      <input type="hidden" name="orderId" value={orderId} />
      {/* The version this page was rendered with; the API refuses the change if it moved on. */}
      <input type="hidden" name="version" value={version} />
      <label htmlFor="teamId" className="block text-sm text-muted">
        {isNew ? "اختر فريقاً لتأكيد الطلب" : "تغيير الفريق"}
      </label>
      <select
        id="teamId"
        name="teamId"
        key={`${version}-${currentTeamId}`}
        defaultValue={currentTeamId ?? ""}
        className="w-full rounded-xl border border-outline bg-background px-3 py-2.5 focus:border-primary focus:outline-none"
      >
        <option value="" disabled>
          اختر فريقاً…
        </option>
        {choices.map((c) => (
          <option key={c.id} value={c.id}>
            {c.label}
            {c.inOrderCity ? " (نفس المدينة)" : ""}
          </option>
        ))}
      </select>
      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-xl bg-primary px-4 py-2.5 font-semibold text-white transition hover:bg-primary-light disabled:opacity-60"
      >
        {pending ? "جارٍ الحفظ…" : isNew ? "إسناد وتأكيد الطلب" : "حفظ الفريق"}
      </button>
      {state.error && (
        <div role="alert" className="rounded-lg bg-error-soft px-4 py-3 text-sm text-error">
          <p>{state.error}</p>
          {state.stale && (
            <button type="button" onClick={() => router.refresh()} className="mt-2 font-semibold underline">
              تحديث الصفحة
            </button>
          )}
        </div>
      )}
      {state.assignedTo && !state.error && (
        <p role="status" className="rounded-lg bg-primary-soft px-4 py-3 text-sm text-primary">
          تم الإسناد إلى {state.assignedTo}.
        </p>
      )}
    </form>
  );
}
