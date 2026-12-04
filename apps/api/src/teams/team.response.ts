import { CityResponse, toCityResponse } from '../catalog/catalog.responses';
import type { City, ServiceCategory, Team } from '../generated/prisma/client';

/** Orders a team is busy with: assigned and not finished. */
export const WORK_IN_PROGRESS = [
  'CONFIRMED',
  'ON_THE_WAY',
  'IN_PROGRESS',
] as const;

export type TeamWithCity = Team & { city: City };

export interface TeamWorkload {
  activeOrders: number;
  completedOrders: number;
}

/** OpenAPI `Team`. Ratings arrive with US-21, so `averageRating` is null for now. */
export interface TeamResponse extends TeamWorkload {
  id: string;
  name: string;
  category: ServiceCategory;
  city: CityResponse;
  isActive: boolean;
  averageRating: number | null;
}

export function toTeamResponse(
  t: TeamWithCity,
  workload: TeamWorkload = { activeOrders: 0, completedOrders: 0 },
): TeamResponse {
  return {
    id: t.id,
    name: t.name,
    category: t.category,
    city: toCityResponse(t.city),
    isActive: t.isActive,
    ...workload,
    averageRating: null,
  };
}
