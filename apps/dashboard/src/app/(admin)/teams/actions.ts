"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { ApiError } from "@/lib/api";
import { errorMessage } from "@/lib/messages";
import { createTeam, updateTeam } from "@/lib/teams/api";
import { parseTeamForm, type TeamField } from "@/lib/teams/form";

export interface TeamFormState {
  values: { name: string; category: string; cityId: string; phone: string };
  /**
   * Counts failed submits. React resets a form after its action runs, and a <select> would fall
   * back to its first default; the form re-mounts its fields on each attempt to keep what was typed.
   */
  attempt: number;
  errors?: Partial<Record<TeamField, string>>;
  error?: string;
}

const teamId = z.uuid();

/** US-19: add a team, or edit one when the form carries its id. */
export async function saveTeam(prev: TeamFormState, formData: FormData): Promise<TeamFormState> {
  const attempt = prev.attempt + 1;
  const values = {
    name: String(formData.get("name") ?? ""),
    category: String(formData.get("category") ?? ""),
    cityId: String(formData.get("cityId") ?? ""),
    phone: String(formData.get("phone") ?? ""),
  };
  const parsed = parseTeamForm(formData);
  if (!parsed.ok) return { values, attempt, errors: parsed.errors };

  const id = formData.get("id");
  try {
    if (id) await updateTeam(teamId.parse(id), parsed.data);
    else await createTeam(parsed.data);
  } catch (e) {
    if (e instanceof z.ZodError) return { values, attempt, error: errorMessage("NOT_FOUND") };
    const code = e instanceof ApiError ? e.code : "UNKNOWN_ERROR";
    // Show a duplicate name next to the name field, where it can be fixed.
    if (code === "TEAM_NAME_TAKEN") return { values, attempt, errors: { name: errorMessage(code) } };
    return { values, attempt, error: errorMessage(code) };
  }
  revalidatePath("/teams");
  redirect("/teams");
}

/** Activate or deactivate a team. A deactivated team keeps its orders and history. */
export async function setTeamActive(formData: FormData): Promise<void> {
  const id = teamId.parse(formData.get("id"));
  await updateTeam(id, { isActive: formData.get("isActive") === "true" });
  revalidatePath("/teams");
}
