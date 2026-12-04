import { Controller, Get, Query } from '@nestjs/common';
import { Roles } from '../auth/roles.decorator';
import { StatsQuery } from './dto/stats.query';
import { StatsResponse, StatsService } from './stats.service';

/** Dashboard overview (US-22, D6). Admins only. */
@Roles('ADMIN')
@Controller('admin/stats')
export class AdminStatsController {
  constructor(private readonly stats: StatsService) {}

  @Get()
  get(@Query() query: StatsQuery): Promise<StatsResponse> {
    return this.stats.get(query);
  }
}
