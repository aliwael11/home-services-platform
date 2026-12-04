"use client";

import { useState } from "react";
import { removeService } from "./actions";

/** Deleting can't be undone from the dashboard, so it asks once more. */
export function DeleteService({ id, category, name }: { id: string; category: string; name: string }) {
  const [confirming, setConfirming] = useState(false);
  return (
    <form
      action={removeService}
      className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-outline bg-surface p-6"
    >
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="category" value={category} />
      <p className="text-sm text-muted">
        الحذف يخفي الخدمة نهائياً من التطبيق ومن هذه الصفحة، وتبقى في الطلبات السابقة. للإيقاف المؤقت استخدم «إخفاء».
      </p>
      {confirming ? (
        <div className="flex shrink-0 items-center gap-2">
          <span className="text-sm font-semibold text-error">حذف «{name}» نهائياً؟</span>
          <button type="submit" className="rounded-xl bg-error px-4 py-2 text-sm font-semibold text-white">
            نعم، احذف
          </button>
          <button
            type="button"
            onClick={() => setConfirming(false)}
            className="rounded-xl border border-outline px-4 py-2 text-sm font-semibold hover:bg-background"
          >
            تراجع
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setConfirming(true)}
          className="shrink-0 rounded-xl border border-error px-4 py-2 text-sm font-semibold text-error hover:bg-error-soft"
        >
          حذف الخدمة
        </button>
      )}
    </form>
  );
}
