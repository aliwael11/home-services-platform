import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { Roles } from '../auth/roles.decorator';
import { CreateTeamDto, TeamsQuery, UpdateTeamDto } from './dto/team.dto';
import { TeamResponse } from './team.response';
import { TeamsService } from './teams.service';

/** Dashboard team management (US-19, E8). Admins only. */
@Roles('ADMIN')
@Controller('admin/teams')
export class TeamsController {
  constructor(private readonly teams: TeamsService) {}

  @Get()
  list(@Query() query: TeamsQuery): Promise<{ data: TeamResponse[] }> {
    return this.teams.list(query);
  }

  @Post()
  create(@Body() dto: CreateTeamDto): Promise<TeamResponse> {
    return this.teams.create(dto);
  }

  @Patch(':teamId')
  update(
    @Param('teamId') teamId: string,
    @Body() dto: UpdateTeamDto,
  ): Promise<TeamResponse> {
    return this.teams.update(teamId, dto);
  }
}
