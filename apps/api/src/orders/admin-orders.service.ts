import { Injectable } from '@nestjs/common';
import { ValidationFailedError } from '../common/errors/app-error';
import { Page, skipTake, toPage } from '../common/pagination/page';
import { isUuid } from '../common/uuid';
import {
  AdminOrderDetailResponse,
  AdminOrderResponse,
  toAdminOrderDetailResponse,
  toAdminOrderResponse,
} from './admin-order.response';
import { adminOrdersOrderBy, adminOrdersWhere } from './admin-orders.filters';
import { isCalendarDate } from './domain/booking-rules';
import { AdminOrdersQuery } from './dto/admin-orders.query';
import { OrderNotFoundError } from './orders.errors';
import { OrdersRepository } from './orders.repository';

/** Orders as the operations team sees them in the dashboard (US-13, US-16). */
@Injectable()
export class AdminOrdersService {
  constructor(private readonly repo: OrdersRepository) {}

  async list(query: AdminOrdersQuery): Promise<Page<AdminOrderResponse>> {
    this.checkDates(query);
    const [orders, total] = await this.repo.listForAdmin(
      adminOrdersWhere(query),
      adminOrdersOrderBy(query.sort),
      skipTake(query),
    );
    return toPage(orders.map(toAdminOrderResponse), total, query);
  }

  async get(id: string): Promise<AdminOrderDetailResponse> {
    const order = isUuid(id) ? await this.repo.findForAdmin(id) : null;
    if (!order) throw new OrderNotFoundError();
    return toAdminOrderDetailResponse(order);
  }

  private checkDates({ dateFrom, dateTo }: AdminOrdersQuery): void {
    for (const [field, value] of [
      ['dateFrom', dateFrom],
      ['dateTo', dateTo],
    ] as const) {
      if (value !== undefined && !isCalendarDate(value)) {
        throw new ValidationFailedError([{ field, code: 'INVALID_DATE' }]);
      }
    }
    if (dateFrom && dateTo && dateFrom > dateTo) {
      throw new ValidationFailedError([
        {
          field: 'dateTo',
          code: 'BEFORE_DATE_FROM',
          message: 'dateTo must be on or after dateFrom',
        },
      ]);
    }
  }
}
