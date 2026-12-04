import type { Locale, OrderStatus } from '../generated/prisma/enums';
import { PushMessage } from './push-sender';

export interface OrderStatusNews {
  orderId: string;
  orderNumber: string;
  status: OrderStatus;
  locale: Locale;
  teamName: string | null;
  reason: string | null;
}

type Texts = Partial<Record<OrderStatus, (n: OrderStatusNews) => string>>;

const BODY: Record<Locale, Texts> = {
  ar: {
    CONFIRMED: (n) =>
      n.teamName
        ? `تم تأكيد طلبك، و${n.teamName} سيصلك في الموعد.`
        : 'تم تأكيد طلبك.',
    ON_THE_WAY: () => 'الفريق في الطريق إليك.',
    IN_PROGRESS: () => 'بدأ الفريق العمل على طلبك.',
    COMPLETED: () => 'اكتمل طلبك. شاركنا تقييمك للخدمة!',
    CANCELLED: (n) =>
      n.reason ? `تم إلغاء طلبك. السبب: ${n.reason}` : 'تم إلغاء طلبك.',
  },
  en: {
    CONFIRMED: (n) =>
      n.teamName
        ? `Your order is confirmed. ${n.teamName} will arrive on time.`
        : 'Your order is confirmed.',
    ON_THE_WAY: () => 'The team is on the way.',
    IN_PROGRESS: () => 'The team has started working on your order.',
    COMPLETED: () => 'Your order is complete. Tell us how it went!',
    CANCELLED: (n) =>
      n.reason
        ? `Your order was cancelled. Reason: ${n.reason}`
        : 'Your order was cancelled.',
  },
};

const BRAND: Record<Locale, string> = { ar: 'التميز', en: 'AL TAMAYOZ' };

/**
 * US-20: the notification for a status change, in the customer's language.
 * Null for statuses customers aren't told about (NEW: they made it themselves).
 * `data.orderId` lets the app open the order when the notification is tapped.
 */
export function orderStatusMessage(n: OrderStatusNews): PushMessage | null {
  const body = BODY[n.locale][n.status];
  if (!body) return null;
  return {
    title: `${BRAND[n.locale]} · ${n.orderNumber}`,
    body: body(n),
    data: { type: 'ORDER_STATUS', orderId: n.orderId, status: n.status },
  };
}
