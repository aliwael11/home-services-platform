import "server-only";
import { adminApi } from "@/lib/admin-api";
import type { Team, TeamInput } from "./types";

export async function listTeams(): Promise<Team[]> {
  return (await adminApi<{ data: Team[] }>("/admin/teams")).data;
}

export function createTeam(input: TeamInput): Promise<Team> {
  return adminApi("/admin/teams", { method: "POST", body: input });
}

export function updateTeam(id: string, changes: Partial<TeamInput> & { isActive?: boolean }): Promise<Team> {
  return adminApi(`/admin/teams/${encodeURIComponent(id)}`, { method: "PATCH", body: changes });
}
