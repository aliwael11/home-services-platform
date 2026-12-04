"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { ApiError } from "@/lib/api";
import { errorMessage } from "@/lib/messages";
import { assignTeam } from "@/lib/orders/api";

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
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? errorMessage("UNKNOWN_ERROR") };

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
