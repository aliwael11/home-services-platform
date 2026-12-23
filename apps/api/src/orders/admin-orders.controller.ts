import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import type { AuthUser } from '../auth/current-user.decorator';
import { CurrentUser } from '../auth/current-user.decorator';
import { Roles } from '../auth/roles.decorator';
import type { Page } from '../common/pagination/page';
import {
  AdminOrderDetailResponse,
  AdminOrderResponse,
} from './admin-order.response';
import {
  AdminOrdersService,
  OrdersSummaryResponse,
} from './admin-orders.service';
import { AdminOrdersQuery } from './dto/admin-orders.query';
import { AssignTeamDto } from './dto/assign-team.dto';
import { ChangeStatusDto } from './dto/change-status.dto';
import { SetPriceDto } from './dto/set-price.dto';

/** Dashboard order management (E6). Admins only; customers get 403. */
@Roles('ADMIN')
@Controller('admin/orders')
export class AdminOrdersController {
  constructor(private readonly orders: AdminOrdersService) {}

  @Get()
  list(@Query() query: AdminOrdersQuery): Promise<Page<AdminOrderResponse>> {
    return this.orders.list(query);
  }

  /** Declared before `:orderId`, or "summary" would be read as an id. */
  @Get('summary')
  summary(): Promise<OrdersSummaryResponse> {
    return this.orders.summary();
  }

  @Get(':orderId')
  get(@Param('orderId') orderId: string): Promise<AdminOrderDetailResponse> {
    return this.orders.get(orderId);
  }

  @Post(':orderId/assign')
  @HttpCode(200)
  assignTeam(
    @CurrentUser() admin: AuthUser,
    @Param('orderId') orderId: string,
    @Body() body: AssignTeamDto,
  ): Promise<AdminOrderDetailResponse> {
    return this.orders.assignTeam(orderId, body, admin.id);
  }

  @Post(':orderId/status')
  @HttpCode(200)
  changeStatus(
    @CurrentUser() admin: AuthUser,
    @Param('orderId') orderId: string,
    @Body() body: ChangeStatusDto,
  ): Promise<AdminOrderDetailResponse> {
    return this.orders.changeStatus(orderId, body, admin.id);
  }

  @Patch(':orderId/price')
  setFinalPrice(
    @Param('orderId') orderId: string,
    @Body() body: SetPriceDto,
  ): Promise<AdminOrderDetailResponse> {
    return this.orders.setFinalPrice(orderId, body);
  }
}
