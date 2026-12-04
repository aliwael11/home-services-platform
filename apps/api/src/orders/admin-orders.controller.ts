import { Controller, Get, Param, Query } from '@nestjs/common';
import { Roles } from '../auth/roles.decorator';
import type { Page } from '../common/pagination/page';
import {
  AdminOrderDetailResponse,
  AdminOrderResponse,
} from './admin-order.response';
import { AdminOrdersService } from './admin-orders.service';
import { AdminOrdersQuery } from './dto/admin-orders.query';

/** Dashboard order management (E6). Admins only; customers get 403. */
@Roles('ADMIN')
@Controller('admin/orders')
export class AdminOrdersController {
  constructor(private readonly orders: AdminOrdersService) {}

  @Get()
  list(@Query() query: AdminOrdersQuery): Promise<Page<AdminOrderResponse>> {
    return this.orders.list(query);
  }

  @Get(':orderId')
  get(@Param('orderId') orderId: string): Promise<AdminOrderDetailResponse> {
    return this.orders.get(orderId);
  }
}
