import { Inject, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ValidationFailedError } from '../common/errors/app-error';
import { Page, skipTake, toPage } from '../common/pagination/page';
import { PageQuery } from '../common/pagination/page.query';
import { isUuid } from '../common/uuid';
import type { OrderStatus } from '../generated/prisma/enums';
import type { Env } from '../config/env';
import { CLOCK } from './clock';
import type { Clock } from './clock';
import { Actor, canTransition } from './domain/order-lifecycle';
import {
  isBookable,
  isCalendarDate,
  Slot,
  SlotConfig,
  slotsForDate,
} from './domain/booking-rules';
import { CreateOrderDto } from './dto/create-order.dto';
import {
  AlreadyRatedError,
  CityUnavailableError,
  IdempotencyKeyReusedError,
  InvalidTransitionError,
  OrderNotCompletedError,
  OrderNotFoundError,
  PaymentMethodUnavailableError,
  ServiceUnavailableError,
  SlotUnavailableError,
} from './orders.errors';
import {
  dateColumn,
  fromDateColumn,
  fromTimeColumn,
  OrderDetailResponse,
  OrderResponse,
  OrderWithHistory,
  OrderWithRelations,
  RatingResponse,
  timeColumn,
  toOrderDetailResponse,
  toOrderResponse,
  toRatingResponse,
} from './order.response';
import { OrdersRepository } from './orders.repository';
import { TeamsRepository } from '../teams/teams.repository';

export interface CreateOrderResult {
  order: OrderResponse;
  /** false when an earlier request with the same Idempotency-Key created it. */
  created: boolean;
}

@Injectable()
export class OrdersService {
  private readonly slots: SlotConfig;

  constructor(
    private readonly repo: OrdersRepository,
    @Inject(CLOCK) private readonly now: Clock,
    private readonly teams: TeamsRepository,
    config: ConfigService<Env, true>,
  ) {
    this.slots = {
      startHour: config.get('SLOTS_START_HOUR', { infer: true }),
      endHour: config.get('SLOTS_END_HOUR', { infer: true }),
      slotHours: config.get('SLOT_LENGTH_HOURS', { infer: true }),
    };
  }

  /** GET /time-slots: BR-01 decides the date, BR-02 each slot. */
  timeSlots(date: string): Slot[] {
    if (!isCalendarDate(date)) {
      throw new ValidationFailedError([
        { field: 'date', code: 'INVALID_DATE' },
      ]);
    }
    const slots = slotsForDate(date, this.now(), this.slots);
    if (!slots) throw new SlotUnavailableError();
    return slots;
  }

  /** POST /orders (US-06). */
  async create(
    customerId: string,
    idempotencyKey: string | undefined,
    dto: CreateOrderDto,
  ): Promise<CreateOrderResult> {
    const key = this.checkIdempotencyKey(idempotencyKey);
    this.checkCoordinates(dto);

    // A retry returns the first result, even if the slot has passed meanwhile.
    const earlier = await this.repo.findByIdempotencyKey(customerId, key);
    if (earlier) return this.replay(earlier, dto);

    if (dto.paymentMethod !== 'CASH') throw new PaymentMethodUnavailableError();
    if (!isCalendarDate(dto.scheduledDate)) {
      throw new ValidationFailedError([
        { field: 'scheduledDate', code: 'INVALID_DATE' },
      ]);
    }
    if (!isBookable(dto.scheduledDate, dto.timeSlot, this.now(), this.slots)) {
      throw new SlotUnavailableError();
    }
    const option = await this.repo.findBookableOption(dto.serviceOptionId);
    if (!option) throw new ServiceUnavailableError();
    const city = await this.repo.findActiveCity(dto.address.cityId);
    if (!city) throw new CityUnavailableError();

    const order = await this.repo.createWithHistory({
      customerId,
      idempotencyKey: key,
      serviceOptionId: option.id,
      cityId: city.id,
      quotedPriceHalalas: option.priceHalalas, // BR-03 snapshot; null = BR-07
      paymentMethod: dto.paymentMethod,
      scheduledDate: dateColumn(dto.scheduledDate),
      timeSlot: timeColumn(dto.timeSlot),
      district: dto.address.district,
      addressDetails: dto.address.details ?? null,
      latitude: dto.address.latitude ?? null,
      longitude: dto.address.longitude ?? null,
      notes: dto.notes ?? null,
    });
    if (order) return { order: toOrderResponse(order), created: true };

    // A parallel request with the same key won the race.
    const winner = await this.repo.findByIdempotencyKey(customerId, key);
    if (!winner)
      throw new Error('Order vanished after an idempotency conflict');
    return this.replay(winner, dto);
  }

  /** GET /orders (US-09): only the caller's orders, newest first. */
  async listMine(
    customerId: string,
    query: PageQuery,
  ): Promise<Page<OrderResponse>> {
    const [orders, total] = await this.repo.listForCustomer(
      customerId,
      skipTake(query),
    );
    return toPage(orders.map(toOrderResponse), total, query);
  }

  /** GET /orders/{id} (US-10): the order with its timeline and team card (US-29). */
  async getMine(customerId: string, id: string): Promise<OrderDetailResponse> {
    const order = await this.findMine(customerId, id);
    const ratings = order.team && (await this.teams.ratings([order.team.id]));
    return toOrderDetailResponse(order, ratings?.get(order.team!.id));
  }

  /** POST /orders/{id}/cancel (US-11): only while NEW (BR-05). */
  async cancelMine(
    customerId: string,
    id: string,
    reason: string | undefined,
  ): Promise<OrderResponse> {
    const order = await this.findMine(customerId, id);
    const updated = await this.changeStatus(order, 'CANCELLED', {
      actor: 'CUSTOMER',
      userId: customerId,
      reason: reason ?? null,
    });
    return toOrderResponse(updated);
  }

  /** POST /orders/{id}/rating (US-21): once, and only when COMPLETED. */
  async rateMine(
    customerId: string,
    id: string,
    stars: number,
    comment: string | undefined,
  ): Promise<RatingResponse> {
    const order = await this.findMine(customerId, id);
    if (order.rating) throw new AlreadyRatedError();
    // COMPLETED is final (PRD §6.3), so the check can't go stale before the insert.
    if (order.status !== 'COMPLETED') throw new OrderNotCompletedError();
    const rating = await this.repo.createRating(
      customerId,
      id,
      stars,
      comment ?? null,
    );
    if (!rating) throw new AlreadyRatedError(); // a parallel request won
    return toRatingResponse(rating);
  }

  private async findMine(
    customerId: string,
    id: string,
  ): Promise<OrderWithHistory> {
    const order = isUuid(id)
      ? await this.repo.findForCustomer(customerId, id)
      : null;
    if (!order) throw new OrderNotFoundError();
    return order;
  }

  /**
   * The one way an order changes status: checks the state machine, then moves it
   * only if nobody else moved it first. Admin status changes (US-15) reuse this.
   */
  private async changeStatus(
    order: OrderWithRelations,
    to: OrderStatus,
    by: { actor: Actor; userId: string; reason: string | null },
  ): Promise<OrderWithHistory> {
    if (!canTransition(order.status, to, by.actor)) {
      throw new InvalidTransitionError(order.status, to);
    }
    const moved = await this.repo.changeStatus({
      orderId: order.id,
      from: order.status,
      to,
      changedById: by.userId,
      reason: by.reason,
    });
    const current = await this.repo.findWithHistory(order.id);
    if (!current) throw new Error('Order vanished during a status change');
    // Lost a race: report the change against the status the order really has now.
    if (!moved) throw new InvalidTransitionError(current.status, to);
    return current;
  }

  private checkIdempotencyKey(key: string | undefined): string {
    if (!key) {
      throw new ValidationFailedError([
        { field: 'Idempotency-Key', code: 'REQUIRED' },
      ]);
    }
    if (!isUuid(key)) {
      throw new ValidationFailedError([
        { field: 'Idempotency-Key', code: 'INVALID_FORMAT' },
      ]);
    }
    return key.toLowerCase();
  }

  private checkCoordinates({ address }: CreateOrderDto): void {
    const hasLat = address.latitude != null;
    const hasLng = address.longitude != null;
    if (hasLat !== hasLng) {
      throw new ValidationFailedError([
        {
          field: hasLat ? 'address.longitude' : 'address.latitude',
          code: 'REQUIRED',
          message: 'latitude and longitude go together',
        },
      ]);
    }
  }

  /** Same key, same booking → the original order. Same key, different booking → error. */
  private replay(
    order: OrderWithRelations,
    dto: CreateOrderDto,
  ): CreateOrderResult {
    const same =
      order.serviceOptionId === dto.serviceOptionId &&
      order.cityId === dto.address.cityId &&
      fromDateColumn(order.scheduledDate) === dto.scheduledDate &&
      fromTimeColumn(order.timeSlot) === dto.timeSlot;
    if (!same) throw new IdempotencyKeyReusedError();
    return { order: toOrderResponse(order), created: false };
  }
}
