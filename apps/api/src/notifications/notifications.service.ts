import { Inject, Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { formatOrderNumber } from '../orders/order.response';
import { DevicesRepository } from './devices.repository';
import { orderStatusMessage } from './order-messages';
import { PUSH_SENDER } from './push-sender';
import type { PushSender } from './push-sender';

/**
 * US-20: tells customers about their orders. Called after a status change has been saved;
 * sending happens in the background and never fails or slows the change itself.
 */
@Injectable()
export class NotificationsService implements OnModuleDestroy {
  private readonly logger = new Logger(NotificationsService.name);
  private readonly inFlight = new Set<Promise<void>>();

  constructor(
    private readonly devices: DevicesRepository,
    @Inject(PUSH_SENDER) private readonly push: PushSender,
  ) {}

  /** Fire and forget: returns at once. Errors are logged, never thrown. */
  orderStatusChanged(orderId: string): void {
    const job = this.sendOrderStatus(orderId)
      .catch((e: unknown) =>
        this.logger.error(
          { err: e, orderId },
          'Order status notification failed',
        ),
      )
      .finally(() => this.inFlight.delete(job));
    this.inFlight.add(job);
  }

  /** Waits for notifications already started. For tests and graceful shutdown. */
  async idle(): Promise<void> {
    while (this.inFlight.size > 0) await Promise.all([...this.inFlight]);
  }

  /** Lets notifications already started finish before the app stops. */
  onModuleDestroy(): Promise<void> {
    return this.idle();
  }

  private async sendOrderStatus(orderId: string): Promise<void> {
    const order = await this.devices.orderNews(orderId);
    if (!order) return;
    const message = orderStatusMessage({
      orderId: order.id,
      orderNumber: formatOrderNumber(order.orderNumber),
      status: order.status,
      locale: order.customer.preferredLocale,
      teamName: order.team?.name ?? null,
      reason: order.cancellationReason,
    });
    if (!message) return;
    const tokens = await this.devices.tokensFor(order.customerId);
    if (tokens.length === 0) return;
    const { invalidTokens } = await this.push.send(tokens, message);
    await this.devices.remove(invalidTokens);
  }
}
