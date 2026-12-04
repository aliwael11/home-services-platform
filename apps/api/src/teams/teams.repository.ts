import { Injectable } from '@nestjs/common';
import { Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { TeamNameTakenError } from './teams.errors';
import {
  TeamRatings,
  TeamWithCity,
  TeamWorkload,
  WORK_IN_PROGRESS,
} from './team.response';

const withCity = { city: true } as const;

@Injectable()
export class TeamsRepository {
  constructor(private readonly prisma: PrismaService) {}

  /** Active teams first, then by category and name. */
  list(where: Prisma.TeamWhereInput): Promise<TeamWithCity[]> {
    return this.prisma.team.findMany({
      where,
      include: withCity,
      orderBy: [{ isActive: 'desc' }, { category: 'asc' }, { name: 'asc' }],
    });
  }

  find(id: string): Promise<TeamWithCity | null> {
    return this.prisma.team.findUnique({ where: { id }, include: withCity });
  }

  findActiveCity(id: string) {
    return this.prisma.city.findFirst({ where: { id, isActive: true } });
  }

  create(data: Prisma.TeamUncheckedCreateInput): Promise<TeamWithCity> {
    return this.uniqueName(() =>
      this.prisma.team.create({ data, include: withCity }),
    );
  }

  update(
    id: string,
    data: Prisma.TeamUncheckedUpdateInput,
  ): Promise<TeamWithCity> {
    return this.uniqueName(() =>
      this.prisma.team.update({ where: { id }, data, include: withCity }),
    );
  }

  /** Active and completed order counts per team, in one query. Teams without orders are absent. */
  async workload(teamIds: string[]): Promise<Map<string, TeamWorkload>> {
    const rows = await this.prisma.order.groupBy({
      by: ['teamId', 'status'],
      where: {
        teamId: { in: teamIds },
        status: { in: [...WORK_IN_PROGRESS, 'COMPLETED'] },
      },
      _count: { _all: true },
    });
    const byTeam = new Map<string, TeamWorkload>();
    for (const r of rows) {
      const w = byTeam.get(r.teamId!) ?? {
        activeOrders: 0,
        completedOrders: 0,
      };
      if (r.status === 'COMPLETED') w.completedOrders += r._count._all;
      else w.activeOrders += r._count._all;
      byTeam.set(r.teamId!, w);
    }
    return byTeam;
  }

  /** Average stars and rating count per team (US-21), in one query. Teams without ratings are absent. */
  async ratings(teamIds: string[]): Promise<Map<string, TeamRatings>> {
    const rows = await this.prisma.$queryRaw<
      { teamId: string; average: number; count: number }[]
    >`
      SELECT o.team_id AS "teamId",
             ROUND(AVG(r.stars), 1)::float8 AS average,
             COUNT(*)::int AS count
      FROM ratings r
      JOIN orders o ON o.id = r.order_id
      WHERE o.team_id = ANY(${teamIds}::uuid[])
      GROUP BY o.team_id`;
    return new Map(
      rows.map((r) => [
        r.teamId,
        { averageRating: r.average, ratingCount: r.count },
      ]),
    );
  }

  private async uniqueName<T>(write: () => Promise<T>): Promise<T> {
    try {
      return await write();
    } catch (e) {
      if (
        e instanceof Prisma.PrismaClientKnownRequestError &&
        e.code === 'P2002'
      ) {
        throw new TeamNameTakenError();
      }
      throw e;
    }
  }
}
