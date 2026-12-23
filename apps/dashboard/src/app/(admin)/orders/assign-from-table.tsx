"use client";

import { useRouter } from "next/navigation";
import { createContext, useActionState, useContext, useState } from "react";
import { useFormStatus } from "react-dom";
import { assignNotice, type AssignResult } from "@/lib/orders/assign-notice";
import type { TeamChoice } from "@/lib/teams/choices";
import { assignTeamAction, type AssignState } from "./[id]/actions";

type Result = AssignState & AssignResult;

const Assign = createContext<{ action: (data: FormData) => void; pending: boolean } | null>(null);

async function assignRow(_prev: Result, data: FormData): Promise<Result> {
  return { ...(await assignTeamAction({}, data)), orderNumber: String(data.get("orderNumber")) };
}

/**
 * US-27: holds the result for the whole table, not the row, so the message stays
 * when an assigned order leaves the filtered list.
 */
export function AssignFromTable({ children }: { children: React.ReactNode }) {
  const [state, action, pending] = useActionState<Result, FormData>(assignRow, {});
  const [closed, setClosed] = useState<Result | null>(null);
  const router = useRouter();
  const notice = state === closed ? null : assignNotice(state);

  return (
    <Assign value={{ action, pending }}>
      <div>
        {/* Sticky, so the result is seen from the last row too; always present, so it is announced. */}
        <div role="status" className="sticky top-4 z-10">
          {notice && (
            <div
              className={`mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl px-5 py-4 text-sm shadow-md ${
                notice.kind === "error" ? "bg-error-soft text-error" : "bg-primary-soft text-primary"
              }`}
            >
              <p>{notice.text}</p>
              <div className="flex gap-4 font-semibold">
                {state.stale && (
                  <button
                    type="button"
                    onClick={() => {
                      setClosed(state);
                      router.refresh();
                    }}
                    className="underline"
                  >
                    تحديث الجدول
                  </button>
                )}
                <button type="button" onClick={() => setClosed(state)}>
                  إغلاق
                </button>
              </div>
            </div>
          )}
        </div>
        {children}
      </div>
    </Assign>
  );
}

/** The team cell of a NEW order. Choosing saves nothing: assigning confirms the order and notifies the customer. */
export function AssignCell({
  orderId,
  orderNumber,
  version,
  choices,
}: {
  orderId: string;
  orderNumber: string;
  version: number;
  choices: TeamChoice[];
}) {
  const assign = useContext(Assign);
  if (choices.length === 0 || !assign) return <span className="text-muted">لا يوجد فريق نشط لهذا القسم</span>;

  return (
    <form action={assign.action} className="flex items-center gap-2" aria-label={`إسناد الطلب ${orderNumber}`}>
      <input type="hidden" name="orderId" value={orderId} />
      <input type="hidden" name="orderNumber" value={orderNumber} />
      {/* The version this row was rendered with; the API refuses the change if it moved on. */}
      <input type="hidden" name="version" value={version} />
      <select
        name="teamId"
        required
        defaultValue=""
        aria-label={`فريق الطلب ${orderNumber}`}
        className="w-40 rounded-lg border border-outline bg-surface px-2 py-2 text-sm focus:border-primary focus:outline-none"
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
      <AssignButton disabled={assign.pending} />
    </form>
  );
}

/** One assignment at a time, so no message is replaced before it is read; only the sent row says "saving". */
function AssignButton({ disabled }: { disabled: boolean }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={disabled}
      className="rounded-lg bg-primary px-3 py-2 text-sm font-semibold text-white transition hover:bg-primary-light disabled:opacity-60"
    >
      {pending ? "جارٍ…" : "إسناد"}
    </button>
  );
}
