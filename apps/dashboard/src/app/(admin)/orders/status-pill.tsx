import { STATUS_CLASSES, STATUS_LABELS } from "@/lib/orders/format";
import type { OrderStatus } from "@/lib/orders/types";

export function StatusPill({ status }: { status: OrderStatus }) {
  return (
    <span
      data-status={status}
      className={`inline-block whitespace-nowrap rounded-full px-3 py-1 text-sm font-semibold ${STATUS_CLASSES[status]}`}
    >
      {STATUS_LABELS[status]}
    </span>
  );
}
