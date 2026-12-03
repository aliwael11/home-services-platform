import {
  Body,
  Controller,
  Get,
  Headers,
  Post,
  Query,
  Res,
} from '@nestjs/common';
import type { Response } from 'express';
import type { AuthUser } from '../auth/current-user.decorator';
import { CurrentUser } from '../auth/current-user.decorator';
import { Public } from '../auth/public.decorator';
import { Roles } from '../auth/roles.decorator';
import { Slot } from './domain/booking-rules';
import { CreateOrderDto } from './dto/create-order.dto';
import { TimeSlotsQuery } from './dto/time-slots.query';
import { OrderResponse } from './order.response';
import { OrdersService } from './orders.service';

@Controller()
export class OrdersController {
  constructor(private readonly orders: OrdersService) {}

  /** Public, so guests see availability before logging in. */
  @Public()
  @Get('time-slots')
  timeSlots(@Query() query: TimeSlotsQuery): { date: string; slots: Slot[] } {
    return { date: query.date, slots: this.orders.timeSlots(query.date) };
  }

  /** 201 for a new order, 200 when the Idempotency-Key was already used (a retry). */
  @Roles('CUSTOMER')
  @Post('orders')
  async create(
    @CurrentUser() user: AuthUser,
    @Headers('idempotency-key') idempotencyKey: string | undefined,
    @Body() body: CreateOrderDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<OrderResponse> {
    const { order, created } = await this.orders.create(
      user.id,
      idempotencyKey,
      body,
    );
    res.status(created ? 201 : 200);
    return order;
  }
}
