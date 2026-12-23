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

/** Customer ratings of the team's orders (US-21). `averageRating` is null until the first one. */
export interface TeamRatings {
  /** Rounded to one decimal, e.g. 4.3. */
  averageRating: number | null;
  ratingCount: number;
}

/** OpenAPI `Team`. */
export interface TeamResponse extends TeamWorkload, TeamRatings {
  id: string;
  name: string;
  category: ServiceCategory;
  city: CityResponse;
  /** Work number, E.164 (US-29). */
  phone: string | null;
  isActive: boolean;
}

export function toTeamResponse(
  t: TeamWithCity,
  workload: TeamWorkload = { activeOrders: 0, completedOrders: 0 },
  ratings: TeamRatings = { averageRating: null, ratingCount: 0 },
): TeamResponse {
  return {
    id: t.id,
    name: t.name,
    category: t.category,
    city: toCityResponse(t.city),
    phone: t.phone,
    isActive: t.isActive,
    ...workload,
    ...ratings,
  };
}
