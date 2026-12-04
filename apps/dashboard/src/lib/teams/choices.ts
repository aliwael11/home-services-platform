import type { Team } from "./types";

export interface TeamChoice {
  id: string;
  name: string;
  /** "فريق التنظيف 1 · أبها" */
  label: string;
  inOrderCity: boolean;
}

/**
 * US-14: the teams an order can go to. Only active teams of the service's category (BR-04),
 * the ones based in the order's city first, then by name.
 */
export function teamChoices(teams: Team[], order: { category: string; cityId: string }): TeamChoice[] {
  return teams
    .filter((t) => t.isActive && t.category === order.category)
    .map((t) => ({
      id: t.id,
      name: t.name,
      label: `${t.name} · ${t.city.name.ar}`,
      inOrderCity: t.city.id === order.cityId,
    }))
    .sort((a, b) => Number(b.inOrderCity) - Number(a.inOrderCity) || a.name.localeCompare(b.name, "ar"));
}
