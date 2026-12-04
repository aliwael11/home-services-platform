"use client";

import { useRouter } from "next/navigation";
import { useActionState, useState } from "react";
import type { StatusAction } from "@/lib/orders/status-actions";
import { changeStatusAction, type OrderActionState } from "./actions";

/** D3 · US-15: one button per allowed next step; cancelling asks for a reason first. */
export function StatusActionsForm({
  orderId,
  version,
  actions,
}: {
  orderId: string;
  version: number;
  actions: StatusAction[];
}) {
  const [state, action, pending] = useActionState<OrderActionState, FormData>(changeStatusAction, {});
  const [cancelling, setCancelling] = useState(false);
  const [reason, setReason] = useState("");
  const steps = actions.filter((a) => a.status !== "CANCELLED");
  const canCancel = actions.some((a) => a.status === "CANCELLED");

  if (actions.length === 0) return <Feedback state={state} />;

  return (
    <div className="space-y-3" data-testid="status-actions">
      {steps.length > 0 && (
        <form action={action} className="space-y-2" aria-label="تغيير حالة الطلب">
          <input type="hidden" name="orderId" value={orderId} />
          <input type="hidden" name="version" value={version} />
          {steps.map((a) => (
            <div key={a.status}>
              <button
                type="submit"
                name="status"
                value={a.status}
                disabled={pending || a.blocked}
                className="w-full rounded-xl bg-primary px-4 py-2.5 font-semibold text-white transition hover:bg-primary-light disabled:cursor-not-allowed disabled:opacity-50"
              >
                {a.label}
              </button>
              {a.blocked && (
                <p className="mt-1 text-sm text-st-on-the-way" data-testid="price-required-hint">
                  حدّد السعر النهائي أولاً، فهذا الطلب سعره بعد المعاينة.
                </p>
              )}
            </div>
          ))}
        </form>
      )}

      {canCancel && !cancelling && (
        <button
          type="button"
          onClick={() => setCancelling(true)}
          disabled={pending}
          className="w-full rounded-xl border border-error px-4 py-2.5 font-semibold text-error transition hover:bg-error-soft disabled:opacity-60"
        >
          إلغاء الطلب
        </button>
      )}
      {canCancel && cancelling && (
        <form action={action} className="space-y-2 rounded-xl border border-error p-3" aria-label="إلغاء الطلب">
          <input type="hidden" name="orderId" value={orderId} />
          <input type="hidden" name="version" value={version} />
          <input type="hidden" name="status" value="CANCELLED" />
          <label htmlFor="reason" className="block text-sm text-muted">
            سبب الإلغاء (يظهر للعميل)
          </label>
          <textarea
            id="reason"
            name="reason"
            rows={2}
            maxLength={500}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            className="w-full rounded-xl border border-outline bg-background px-3 py-2 focus:border-primary focus:outline-none"
          />
          <div className="flex gap-2">
            <button
              type="submit"
              disabled={pending}
              className="flex-1 rounded-xl bg-error px-4 py-2 font-semibold text-white disabled:opacity-60"
            >
              {pending ? "جارٍ الإلغاء…" : "تأكيد الإلغاء"}
            </button>
            <button
              type="button"
              onClick={() => setCancelling(false)}
              className="rounded-xl border border-outline px-4 py-2 font-semibold hover:bg-background"
            >
              تراجع
            </button>
          </div>
        </form>
      )}
      <Feedback state={state} />
    </div>
  );
}

/**
 * The error, with a reload when the order moved on. Success needs no message: the page re-renders
 * with the new status, price and history, and the forms re-mount (keyed by version).
 */
export function Feedback({ state }: { state: OrderActionState }) {
  const router = useRouter();
  if (!state.error) return null;
  return (
    <div role="alert" className="rounded-lg bg-error-soft px-4 py-3 text-sm text-error">
      <p>{state.error}</p>
      {state.stale && (
        <button type="button" onClick={() => router.refresh()} className="mt-2 font-semibold underline">
          تحديث الصفحة
        </button>
      )}
    </div>
  );
}
