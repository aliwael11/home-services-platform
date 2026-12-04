import { Module } from '@nestjs/common';
import { AdminOrdersController } from './admin-orders.controller';
import { AdminOrdersService } from './admin-orders.service';
import { CLOCK, systemClock } from './clock';
import { OrdersController } from './orders.controller';
import { OrdersRepository } from './orders.repository';
import { OrdersService } from './orders.service';

@Module({
  controllers: [OrdersController, AdminOrdersController],
  providers: [
    OrdersRepository,
    OrdersService,
    AdminOrdersService,
    { provide: CLOCK, useValue: systemClock },
  ],
})
export class OrdersModule {}
