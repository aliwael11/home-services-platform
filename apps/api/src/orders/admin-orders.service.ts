import { Inject, Injectable } from '@nestjs/common';
import { NotificationsService } from '../notifications/notifications.service';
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
import type { Clock } from './clock';
import { CLOCK } from './clock';
import { businessNow, isCalendarDate, monthOf } from './domain/booking-rules';
import { AdminOrdersQuery } from './dto/admin-orders.query';
import { AssignTeamDto } from './dto/assign-team.dto';
import { ChangeStatusDto } from './dto/change-status.dto';
import { SetPriceDto } from './dto/set-price.dto';
import { canTransition } from './domain/order-lifecycle';
import {
  InvalidTransitionError,
  OrderClosedError,
  OrderNotFoundError,
  PriceRequiredError,
  TeamCategoryMismatchError,
  TeamUnavailableError,
  VersionConflictError,
} from './orders.errors';
import { OrdersRepository } from './orders.repository';

/** OpenAPI `OrdersSummary`. */
export interface OrdersSummaryResponse {
  new: number;
  inProgress: number;
  completedToday: number;
  monthRevenue: { amount: number; currency: 'SAR' };
}

/** Orders as the operations team sees them in the dashboard (US-13, US-16). */
@Injectable()
export class AdminOrdersService {
  constructor(
    private readonly repo: OrdersRepository,
    private readonly notifications: NotificationsService,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  /** US-26: the numbers above the orders table, for the current day and month in Riyadh. */
  async summary(): Promise<OrdersSummaryResponse> {
    const today = businessNow(this.clock()).date;
    const row = await this.repo.summary(today, monthOf(today));
    return {
      ...row,
      monthRevenue: { amount: row.monthRevenue, currency: 'SAR' },
    };
  }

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

  /**
   * US-14: give the order to a team. A NEW order becomes CONFIRMED; a CONFIRMED one keeps its
   * status and only changes team. The team must be active and serve the service's category (BR-04).
   */
  async assignTeam(
    id: string,
    dto: AssignTeamDto,
    adminId: string,
  ): Promise<AdminOrderDetailResponse> {
    const order = isUuid(id) ? await this.repo.findForAdmin(id) : null;
    if (!order) throw new OrderNotFoundError();
    if (order.status !== 'NEW' && order.status !== 'CONFIRMED') {
      throw new InvalidTransitionError(order.status, 'CONFIRMED');
    }
    if (order.version !== dto.version) throw new VersionConflictError();

    const team = await this.repo.findTeam(dto.teamId);
    if (!team?.isActive) throw new TeamUnavailableError();
    if (team.category !== order.serviceOption.service.category) {
      throw new TeamCategoryMismatchError();
    }

    const assigned = await this.repo.assignTeam({
      orderId: order.id,
      from: order.status,
      version: dto.version,
      teamId: team.id,
      changedById: adminId,
    });
    // Someone changed the order between our read and our write.
    if (!assigned) throw new VersionConflictError();
    // US-20: NEW → CONFIRMED is news for the customer; a change of team is not.
    if (order.status === 'NEW') this.notifications.orderStatusChanged(order.id);
    return this.get(order.id);
  }

  /**
   * US-15: move the order one step along the lifecycle (PRD §6.3). Cancelling needs a reason;
   * completing needs a price (BR-07). Conditional on status and version, like assigning.
   */
  async changeStatus(
    id: string,
    dto: ChangeStatusDto,
    adminId: string,
  ): Promise<AdminOrderDetailResponse> {
    if (dto.status === 'CANCELLED' && !dto.reason) {
      throw new ValidationFailedError([
        {
          field: 'reason',
          code: 'REQUIRED',
          message: 'A reason is required to cancel',
        },
      ]);
    }
    const order = isUuid(id) ? await this.repo.findForAdmin(id) : null;
    if (!order) throw new OrderNotFoundError();
    if (!canTransition(order.status, dto.status, 'ADMIN')) {
      throw new InvalidTransitionError(order.status, dto.status);
    }
    if (order.version !== dto.version) throw new VersionConflictError();
    if (
      dto.status === 'COMPLETED' &&
      order.quotedPriceHalalas === null &&
      order.finalPriceHalalas === null
    ) {
      throw new PriceRequiredError();
    }

    const moved = await this.repo.changeStatus({
      orderId: order.id,
      from: order.status,
      to: dto.status,
      version: dto.version,
      changedById: adminId,
      reason: dto.reason ?? null,
    });
    if (!moved) throw new VersionConflictError();
    this.notifications.orderStatusChanged(order.id); // US-20
    return this.get(order.id);
  }

  /** US-15 / BR-07: set the final price while the order is open. */
  async setFinalPrice(
    id: string,
    dto: SetPriceDto,
  ): Promise<AdminOrderDetailResponse> {
    const order = isUuid(id) ? await this.repo.findForAdmin(id) : null;
    if (!order) throw new OrderNotFoundError();
    if (order.status === 'COMPLETED' || order.status === 'CANCELLED') {
      throw new OrderClosedError();
    }
    if (order.version !== dto.version) throw new VersionConflictError();
    const saved = await this.repo.setFinalPrice(
      order.id,
      dto.version,
      dto.amount,
    );
    if (!saved) throw new VersionConflictError();
    return this.get(order.id);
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
