/** The result of assigning one order from the table (US-27). */
export interface AssignResult {
  orderNumber?: string;
  assignedTo?: string;
  error?: string;
}

/** The message above the table. It names the order, because its row may be gone from the filtered list. */
export function assignNotice(r: AssignResult): { kind: "success" | "error"; text: string } | null {
  if (r.error) return { kind: "error", text: `لم يُسند الطلب ${r.orderNumber}. ${r.error}` };
  if (r.assignedTo) return { kind: "success", text: `تم إسناد الطلب ${r.orderNumber} إلى ${r.assignedTo}.` };
  return null;
}
