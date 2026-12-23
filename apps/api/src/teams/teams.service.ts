import { Injectable } from '@nestjs/common';
import { ValidationFailedError } from '../common/errors/app-error';
import { isUuid } from '../common/uuid';
import { CityUnavailableError } from '../orders/orders.errors';
import { CreateTeamDto, TeamsQuery, UpdateTeamDto } from './dto/team.dto';
import { TeamResponse, TeamWithCity, toTeamResponse } from './team.response';
import { TeamHasActiveOrdersError, TeamNotFoundError } from './teams.errors';
import { TeamsRepository } from './teams.repository';

/** US-19: the teams that do the work. Teams are never deleted, only deactivated. */
@Injectable()
export class TeamsService {
  constructor(private readonly repo: TeamsRepository) {}

  async list(query: TeamsQuery): Promise<{ data: TeamResponse[] }> {
    const teams = await this.repo.list({
      category: query.category,
      cityId: query.cityId,
      isActive: query.active,
    });
    return { data: await this.withWorkload(teams) };
  }

  async create(dto: CreateTeamDto): Promise<TeamResponse> {
    await this.checkCity(dto.cityId);
    return toTeamResponse(
      await this.repo.create({
        name: dto.name,
        category: dto.category,
        cityId: dto.cityId,
        phone: dto.phone ?? null,
        isActive: dto.isActive ?? true,
      }),
    );
  }

  async update(id: string, dto: UpdateTeamDto): Promise<TeamResponse> {
    const changes = Object.fromEntries(
      Object.entries(dto).filter(([, v]) => v !== undefined),
    ) as UpdateTeamDto;
    if (Object.keys(changes).length === 0) {
      throw new ValidationFailedError([{ field: 'body', code: 'EMPTY' }]);
    }

    const team = isUuid(id) ? await this.repo.find(id) : null;
    if (!team) throw new TeamNotFoundError();
    if (changes.cityId && changes.cityId !== team.cityId) {
      await this.checkCity(changes.cityId);
    }
    if (changes.category && changes.category !== team.category) {
      const { activeOrders } = (await this.repo.workload([id])).get(id) ?? {
        activeOrders: 0,
      };
      if (activeOrders > 0) throw new TeamHasActiveOrdersError(activeOrders);
    }

    const updated = await this.repo.update(id, changes);
    return (await this.withWorkload([updated]))[0];
  }

  private async checkCity(cityId: string): Promise<void> {
    if (!(await this.repo.findActiveCity(cityId))) {
      throw new CityUnavailableError();
    }
  }

  private async withWorkload(teams: TeamWithCity[]): Promise<TeamResponse[]> {
    if (teams.length === 0) return [];
    const ids = teams.map((t) => t.id);
    const [workload, ratings] = await Promise.all([
      this.repo.workload(ids),
      this.repo.ratings(ids),
    ]);
    return teams.map((t) =>
      toTeamResponse(t, workload.get(t.id), ratings.get(t.id)),
    );
  }
}
