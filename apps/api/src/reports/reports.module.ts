import { Module } from '@nestjs/common';
import { AdminStatsController } from './admin-stats.controller';
import { StatsRepository } from './stats.repository';
import { StatsService } from './stats.service';

/** E11 reports. */
@Module({
  controllers: [AdminStatsController],
  providers: [StatsRepository, StatsService],
})
export class ReportsModule {}
