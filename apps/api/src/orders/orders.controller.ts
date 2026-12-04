import {
  Body,
  Controller,
  Get,
  Headers,
  HttpCode,
  Param,
  Post,
  Query,
  Res,
} from '@nestjs/common';
import type { Response } from 'express';
import type { AuthUser } from '../auth/current-user.decorator';
import { CurrentUser } from '../auth/current-user.decorator';
import type { Page } from '../common/pagination/page';
import { PageQuery } from '../common/pagination/page.query';
import { Public } from '../auth/public.decorator';
import { Roles } from '../auth/roles.decorator';
import { Slot } from './domain/booking-rules';
import { CancelOrderDto } from './dto/cancel-order.dto';
import { CreateOrderDto } from './dto/create-order.dto';
import { TimeSlotsQuery } from './dto/time-slots.query';
import { RateOrderDto } from './dto/rate-order.dto';
import {
  OrderDetailResponse,
  OrderResponse,
  RatingResponse,
} from './order.response';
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

  @Roles('CUSTOMER')
  @Get('orders')
  listMine(
    @CurrentUser() user: AuthUser,
    @Query() query: PageQuery,
  ): Promise<Page<OrderResponse>> {
    return this.orders.listMine(user.id, query);
  }

  @Roles('CUSTOMER')
  @Get('orders/:orderId')
  getMine(
    @CurrentUser() user: AuthUser,
    @Param('orderId') orderId: string,
  ): Promise<OrderDetailResponse> {
    return this.orders.getMine(user.id, orderId);
  }

  @Roles('CUSTOMER')
  @Post('orders/:orderId/cancel')
  @HttpCode(200)
  cancelMine(
    @CurrentUser() user: AuthUser,
    @Param('orderId') orderId: string,
    @Body() body: CancelOrderDto,
  ): Promise<OrderResponse> {
    return this.orders.cancelMine(user.id, orderId, body.reason);
  }

  @Roles('CUSTOMER')
  @Post('orders/:orderId/rating')
  rateMine(
    @CurrentUser() user: AuthUser,
    @Param('orderId') orderId: string,
    @Body() body: RateOrderDto,
  ): Promise<RatingResponse> {
    return this.orders.rateMine(user.id, orderId, body.stars, body.comment);
  }
}
