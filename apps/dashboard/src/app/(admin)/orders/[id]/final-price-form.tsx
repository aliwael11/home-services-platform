"use client";

import { useActionState, useState } from "react";
import type { Money } from "@/lib/orders/types";
import { setPriceAction, type OrderActionState } from "./actions";
import { Feedback } from "./status-actions-form";

/** D3 · US-15 / BR-07: the final price of an order priced after inspection, in SAR incl. VAT. */
export function FinalPriceForm({
  orderId,
  version,
  finalPrice,
}: {
  orderId: string;
  version: number;
  finalPrice: Money;
}) {
  const [state, action, pending] = useActionState<OrderActionState, FormData>(setPriceAction, {});
  const [amount, setAmount] = useState(finalPrice ? String(finalPrice.amount / 100) : "");

  return (
    <form action={action} className="space-y-2" aria-label="السعر النهائي">
      <input type="hidden" name="orderId" value={orderId} />
      <input type="hidden" name="version" value={version} />
      <label htmlFor="amount" className="block text-sm text-muted">
        السعر النهائي بعد المعاينة (ريال، شامل الضريبة)
      </label>
      <div className="flex gap-2">
        <input
          id="amount"
          name="amount"
          inputMode="decimal"
          dir="ltr"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          placeholder="350"
          className="min-w-0 flex-1 rounded-xl border border-outline bg-background px-3 py-2.5 text-end focus:border-primary focus:outline-none"
        />
        <button
          type="submit"
          disabled={pending}
          className="rounded-xl border border-primary px-4 py-2.5 font-semibold text-primary transition hover:bg-primary-soft disabled:opacity-60"
        >
          {pending ? "جارٍ الحفظ…" : finalPrice ? "تعديل السعر" : "حفظ السعر"}
        </button>
      </div>
      <Feedback state={state} />
    </form>
  );
}
