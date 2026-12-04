import { orderStatusMessage, OrderStatusNews } from './order-messages';

const news = (over: Partial<OrderStatusNews> = {}): OrderStatusNews => ({
  orderId: 'o1',
  orderNumber: 'TM-1005',
  status: 'ON_THE_WAY',
  locale: 'ar',
  teamName: 'فريق التنظيف 1',
  reason: null,
  ...over,
});

describe('orderStatusMessage (US-20)', () => {
  it('Arabic, with the order number and the data the app needs to open it', () => {
    expect(orderStatusMessage(news())).toEqual({
      title: 'التميز · TM-1005',
      body: 'الفريق في الطريق إليك.',
      data: { type: 'ORDER_STATUS', orderId: 'o1', status: 'ON_THE_WAY' },
    });
  });

  it('English for customers who chose it', () => {
    expect(orderStatusMessage(news({ locale: 'en' }))).toMatchObject({
      title: 'AL TAMAYOZ · TM-1005',
      body: 'The team is on the way.',
    });
  });

  it('confirmation names the team', () => {
    expect(orderStatusMessage(news({ status: 'CONFIRMED' }))?.body).toBe(
      'تم تأكيد طلبك، وفريق التنظيف 1 سيصلك في الموعد.',
    );
    expect(
      orderStatusMessage(news({ status: 'CONFIRMED', locale: 'en' }))?.body,
    ).toBe('Your order is confirmed. فريق التنظيف 1 will arrive on time.');
  });

  it('cancellation gives the reason when there is one', () => {
    expect(
      orderStatusMessage(news({ status: 'CANCELLED', reason: 'العميل مسافر' }))
        ?.body,
    ).toBe('تم إلغاء طلبك. السبب: العميل مسافر');
    expect(
      orderStatusMessage(news({ status: 'CANCELLED', locale: 'en' }))?.body,
    ).toBe('Your order was cancelled.');
  });

  it('every status after NEW has a text in both languages', () => {
    for (const status of [
      'CONFIRMED',
      'ON_THE_WAY',
      'IN_PROGRESS',
      'COMPLETED',
      'CANCELLED',
    ] as const) {
      for (const locale of ['ar', 'en'] as const) {
        expect(orderStatusMessage(news({ status, locale }))?.body).toBeTruthy();
      }
    }
  });

  it('nothing for NEW: the customer just made it', () => {
    expect(orderStatusMessage(news({ status: 'NEW' }))).toBeNull();
  });
});
