import { Module } from '@nestjs/common';
import { CLOCK, systemClock } from './clock';
import { OrdersController } from './orders.controller';
import { OrdersRepository } from './orders.repository';
import { OrdersService } from './orders.service';

@Module({
  controllers: [OrdersController],
  providers: [
    OrdersRepository,
    OrdersService,
    { provide: CLOCK, useValue: systemClock },
  ],
})
export class OrdersModule {}
