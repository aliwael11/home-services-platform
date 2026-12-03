import { Inject, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ValidationFailedError } from '../common/errors/app-error';
import type { Env } from '../config/env';
import { CLOCK } from './clock';
import type { Clock } from './clock';
import {
  isBookable,
  isCalendarDate,
  Slot,
  SlotConfig,
  slotsForDate,
} from './domain/booking-rules';
import { CreateOrderDto } from './dto/create-order.dto';
import {
  CityUnavailableError,
  IdempotencyKeyReusedError,
  PaymentMethodUnavailableError,
  ServiceUnavailableError,
  SlotUnavailableError,
} from './orders.errors';
import {
  dateColumn,
  fromDateColumn,
  fromTimeColumn,
  OrderResponse,
  OrderWithRelations,
  timeColumn,
  toOrderResponse,
} from './order.response';
import { OrdersRepository } from './orders.repository';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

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

  private checkIdempotencyKey(key: string | undefined): string {
    if (!key) {
      throw new ValidationFailedError([
        { field: 'Idempotency-Key', code: 'REQUIRED' },
      ]);
    }
    if (!UUID.test(key)) {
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
