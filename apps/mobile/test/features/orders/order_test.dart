import 'package:altamayoz_app/features/orders/application/orders_providers.dart';
import 'package:altamayoz_app/features/orders/domain/order.dart';
import 'package:flutter_test/flutter_test.dart';

import '../../helpers/fakes.dart';

Map<String, Object?> _json({
  String status = 'NEW',
  Object? history,
  Object? team,
  Object? rating,
}) => {
  'id': 'o1',
  'orderNumber': 'TM-1001',
  'status': status,
  'service': {
    'serviceName': {'ar': 'خزانات', 'en': 'Tanks'},
    'optionLabel': {'ar': 'علوي', 'en': 'Rooftop'},
    'icon': 'water_drop',
  },
  'city': {
    'id': 'c1',
    'name': {'ar': 'أبها', 'en': 'Abha'},
  },
  'district': 'Al Mansak',
  'addressDetails': null,
  'scheduledDate': '2026-12-05',
  'timeSlot': '10:00',
  'quotedPrice': null,
  'finalPrice': {'amount': 35000, 'currency': 'SAR'},
  'notes': null,
  'cancellationReason': null,
  'team': team,
  'rating': rating,
  'createdAt': '2026-12-04T06:15:00.000Z',
  'history': ?history,
};

void main() {
  test('parses an order; the final price wins over the quoted one (BR-07)', () {
    final o = Order.fromJson(_json());
    expect(o.status, OrderStatus.newOrder);
    expect(o.scheduledDate, DateTime.utc(2026, 12, 5));
    expect(o.price?.halalas, 35000);
    expect(o.history, isEmpty); // the list has no timeline
    expect(o.canCancel, isTrue);
    expect(o.team, isNull); // not assigned yet
  });

  test('reads the team once assigned (US-14)', () {
    final o = Order.fromJson(
      _json(status: 'CONFIRMED', team: {'id': 't1', 'name': 'فريق التنظيف 1'}),
    );
    expect(o.team?.name, 'فريق التنظيف 1');
    expect(o.team?.phone, isNull); // the list has the name only
  });

  test('reads the team card (US-29)', () {
    final team = Order.fromJson(
      _json(
        status: 'ON_THE_WAY',
        team: {
          'id': 't1',
          'name': 'فريق التنظيف 1',
          'phone': '+966500000101',
          'averageRating': 5,
          'ratingCount': 3,
        },
      ),
    ).team!;
    expect(team.phone, '+966500000101');
    expect(team.averageRating, 5.0);
    expect(team.ratingCount, 3);
  });

  group('rating (US-21)', () {
    test('a completed order without a rating can be rated', () {
      final o = Order.fromJson(_json(status: 'COMPLETED'));
      expect(o.rating, isNull);
      expect(o.canRate, isTrue);
    });

    test('reads the rating; a rated order cannot be rated again', () {
      final o = Order.fromJson(
        _json(
          status: 'COMPLETED',
          rating: {
            'stars': 4,
            'comment': 'شغل ممتاز',
            'createdAt': '2026-12-04T10:00:00.000Z',
          },
        ),
      );
      expect(o.rating?.stars, 4);
      expect(o.rating?.comment, 'شغل ممتاز');
      expect(o.rating?.createdAt, DateTime.utc(2026, 12, 4, 10));
      expect(o.canRate, isFalse);
    });

    test('only completed orders can be rated', () {
      for (final s in [
        'NEW',
        'CONFIRMED',
        'ON_THE_WAY',
        'IN_PROGRESS',
        'CANCELLED',
      ]) {
        expect(Order.fromJson(_json(status: s)).canRate, isFalse, reason: s);
      }
    });
  });

  test('parses the timeline and finds when each step was reached', () {
    final o = Order.fromJson(
      _json(
        status: 'CONFIRMED',
        history: [
          {
            'fromStatus': null,
            'toStatus': 'NEW',
            'reason': null,
            'changedAt': '2026-12-04T06:15:00.000Z',
          },
          {
            'fromStatus': 'NEW',
            'toStatus': 'CONFIRMED',
            'reason': null,
            'changedAt': '2026-12-04T06:22:00.000Z',
          },
        ],
      ),
    );
    expect(
      o.reachedAt(OrderStatus.confirmed),
      DateTime.utc(2026, 12, 4, 6, 22),
    );
    expect(o.reachedAt(OrderStatus.onTheWay), isNull);
    expect(o.canCancel, isFalse); // BR-05
  });

  test('every API status maps both ways', () {
    for (final s in OrderStatus.values) {
      expect(OrderStatus.fromApi(s.api), s);
    }
  });

  test('Current holds active orders, Past completed and cancelled', () {
    final list = MyOrders(
      orders: [
        for (final (i, s) in OrderStatus.values.indexed)
          sampleOrder(id: '$i', number: 'TM-$i', status: s),
      ],
      page: 1,
      hasMore: false,
    );
    expect(list.current.map((o) => o.status), [
      OrderStatus.newOrder,
      OrderStatus.confirmed,
      OrderStatus.onTheWay,
      OrderStatus.inProgress,
    ]);
    expect(list.past.map((o) => o.status), [
      OrderStatus.completed,
      OrderStatus.cancelled,
    ]);
  });
}
