import "server-only";
import { adminApi } from "@/lib/admin-api";
import type { Team, TeamInput } from "./types";

export async function listTeams(filters: { category?: string; active?: boolean } = {}): Promise<Team[]> {
  const qs = new URLSearchParams();
  if (filters.category) qs.set("category", filters.category);
  if (filters.active !== undefined) qs.set("active", String(filters.active));
  const query = qs.size ? `?${qs}` : "";
  return (await adminApi<{ data: Team[] }>(`/admin/teams${query}`)).data;
}

export function createTeam(input: TeamInput): Promise<Team> {
  return adminApi("/admin/teams", { method: "POST", body: input });
}

export function updateTeam(id: string, changes: Partial<TeamInput> & { isActive?: boolean }): Promise<Team> {
  return adminApi(`/admin/teams/${encodeURIComponent(id)}`, { method: "PATCH", body: changes });
}
