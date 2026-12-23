import { describe, expect, it } from "vitest";
import { teamChoices } from "../teams/choices";
import type { Team } from "../teams/types";

const ABHA = { id: "c-abha", name: { ar: "أبها", en: "Abha" } };
const KHAMIS = { id: "c-khamis", name: { ar: "خميس مشيط", en: "Khamis Mushait" } };

const team = (id: string, name: string, over: Partial<Team> = {}): Team => ({
  id,
  name,
  category: "CLEANING",
  city: ABHA,
  isActive: true,
  activeOrders: 0,
  completedOrders: 0,
  averageRating: null,
  ratingCount: 0,
  phone: null,
  ...over,
});

describe("teamChoices (US-14)", () => {
  const teams = [
    team("t1", "فريق التنظيف 2", { city: KHAMIS }),
    team("t2", "فريق التنظيف 1", { city: KHAMIS }),
    team("t3", "فريق التنظيف 3"),
    team("t4", "فريق مكافحة 1", { category: "PEST_CONTROL" }),
    team("t5", "فريق التنظيف 4", { isActive: false }),
  ];

  it("offers only active teams of the service's category (BR-04), the order's city first", () => {
    expect(teamChoices(teams, { category: "CLEANING", cityId: KHAMIS.id })).toEqual([
      { id: "t2", name: "فريق التنظيف 1", label: "فريق التنظيف 1 · خميس مشيط", inOrderCity: true },
      { id: "t1", name: "فريق التنظيف 2", label: "فريق التنظيف 2 · خميس مشيط", inOrderCity: true },
      { id: "t3", name: "فريق التنظيف 3", label: "فريق التنظيف 3 · أبها", inOrderCity: false },
    ]);
  });

  it("puts the other city's team first when the order is there", () => {
    expect(teamChoices(teams, { category: "CLEANING", cityId: ABHA.id }).map((c) => c.id)).toEqual(["t3", "t2", "t1"]);
  });

  it("is empty when no active team serves the category", () => {
    expect(teamChoices(teams, { category: "PIGEON_CONTROL", cityId: ABHA.id })).toEqual([]);
  });
});
