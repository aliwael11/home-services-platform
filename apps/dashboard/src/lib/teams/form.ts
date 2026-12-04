import { z } from "zod";
import { SERVICE_CATEGORIES } from "../orders/types";
import type { TeamInput } from "./types";

export type TeamField = keyof TeamInput;

/** Same limits as the API's TeamInput, checked first so most mistakes never leave the dashboard. */
const schema = z.object({
  name: z.string().trim().min(2, "الاسم من حرفين على الأقل").max(100, "الاسم أطول من 100 حرف"),
  category: z.enum(SERVICE_CATEGORIES, "اختر القسم"),
  cityId: z.uuid("اختر المدينة"),
});

/** Reads the add/edit team form. */
export function parseTeamForm(
  form: FormData,
): { ok: true; data: TeamInput } | { ok: false; errors: Partial<Record<TeamField, string>> } {
  const parsed = schema.safeParse({
    name: String(form.get("name") ?? ""),
    category: form.get("category") ?? undefined,
    cityId: form.get("cityId") ?? undefined,
  });
  if (parsed.success) return { ok: true, data: parsed.data };
  const errors: Partial<Record<TeamField, string>> = {};
  for (const issue of parsed.error.issues) {
    const field = issue.path[0] as TeamField;
    errors[field] ??= issue.message;
  }
  return { ok: false, errors };
}
