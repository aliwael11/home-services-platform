"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { ApiError } from "@/lib/api";
import { errorMessage } from "@/lib/messages";
import { assignTeam, changeStatus, setFinalPrice } from "@/lib/orders/api";
import { sarToHalalas } from "@/lib/orders/status-actions";

export interface AssignState {
  error?: string;
  /** Set after a successful assignment, so the form can say so. */
  assignedTo?: string;
  /** The order changed under us: offer a reload instead of a retry. */
  stale?: boolean;
}

const form = z.object({
  orderId: z.uuid(),
  teamId: z.uuid("اختر فريقاً"),
  version: z.coerce.number().int().min(0),
});

/** US-14: assign the order to the chosen team, guarded by the version the page was rendered with. */
export async function assignTeamAction(_prev: AssignState, formData: FormData): Promise<AssignState> {
  const parsed = form.safeParse(Object.fromEntries(formData));
  if (!parsed.success)
    return {
      error: parsed.error.issues[0]?.message ?? errorMessage("UNKNOWN_ERROR"),
    };

  const { orderId, teamId, version } = parsed.data;
  try {
    const order = await assignTeam(orderId, teamId, version);
    revalidatePath(`/orders/${orderId}`);
    revalidatePath("/orders");
    return { assignedTo: order.team?.name };
  } catch (e) {
    const code = e instanceof ApiError ? e.code : "UNKNOWN_ERROR";
    return {
      error: errorMessage(code),
      stale: code === "ORDER_VERSION_CONFLICT" || code === "ORDER_INVALID_TRANSITION",
    };
  }
}

export interface OrderActionState {
  error?: string;
  stale?: boolean;
  /** Bumped on every submit, so the form's fields can re-mount with what the admin typed. */
  attempt?: number;
}

const STALE_CODES = new Set(["ORDER_VERSION_CONFLICT", "ORDER_INVALID_TRANSITION", "ORDER_CLOSED"]);

function failure(e: unknown, attempt: number): OrderActionState {
  const code = e instanceof ApiError ? e.code : "UNKNOWN_ERROR";
  return { error: errorMessage(code), stale: STALE_CODES.has(code), attempt };
}

function refresh(orderId: string) {
  revalidatePath(`/orders/${orderId}`);
  revalidatePath("/orders");
}

const statusForm = z
  .object({
    orderId: z.uuid(),
    version: z.coerce.number().int().min(0),
    status: z.enum(["ON_THE_WAY", "IN_PROGRESS", "COMPLETED", "CANCELLED"]),
    reason: z
      .string()
      .trim()
      .max(500, "السبب طويل جداً (500 حرف كحد أقصى)")
      .optional()
      .transform((r) => r || undefined),
  })
  .refine((f) => f.status !== "CANCELLED" || f.reason, {
    message: "اكتب سبب الإلغاء",
    path: ["reason"],
  });

/** US-15: one step along the lifecycle, guarded by the version the page was rendered with. */
export async function changeStatusAction(prev: OrderActionState, formData: FormData): Promise<OrderActionState> {
  const attempt = (prev.attempt ?? 0) + 1;
  const parsed = statusForm.safeParse(Object.fromEntries(formData));
  if (!parsed.success)
    return {
      error: parsed.error.issues[0]?.message ?? errorMessage("UNKNOWN_ERROR"),
      attempt,
    };
  const { orderId, ...body } = parsed.data;
  try {
    await changeStatus(orderId, body);
  } catch (e) {
    return failure(e, attempt);
  }
  refresh(orderId);
  return { attempt };
}

const priceForm = z.object({
  orderId: z.uuid(),
  version: z.coerce.number().int().min(0),
  amount: z.string(),
});

/** US-15 / BR-07: the final price, typed in SAR. */
export async function setPriceAction(prev: OrderActionState, formData: FormData): Promise<OrderActionState> {
  const attempt = (prev.attempt ?? 0) + 1;
  const parsed = priceForm.safeParse(Object.fromEntries(formData));
  const amount = parsed.success ? sarToHalalas(parsed.data.amount) : null;
  if (!parsed.success || amount === null) {
    return {
      error: "اكتب السعر بالريال، مثل 350 أو 350.50 (حتى 100,000 ريال)",
      attempt,
    };
  }
  try {
    await setFinalPrice(parsed.data.orderId, amount, parsed.data.version);
  } catch (e) {
    return failure(e, attempt);
  }
  refresh(parsed.data.orderId);
  return { attempt };
}
