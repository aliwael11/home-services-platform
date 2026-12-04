import 'dart:math';

import 'package:altamayoz_app/features/booking/domain/booking.dart';
import 'package:altamayoz_app/features/booking/presentation/booking_widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:intl/date_symbol_data_local.dart';

import '../../helpers/fakes.dart';

void main() {
  test('riyadhToday: 21:30 UTC is already the next day in Riyadh', () {
    expect(
      riyadhToday(DateTime.utc(2026, 12, 4, 21, 30)),
      DateTime.utc(2026, 12, 5),
    );
    expect(
      riyadhToday(DateTime.utc(2026, 12, 4, 20, 59)),
      DateTime.utc(2026, 12, 4),
    );
  });

  test('bookableDates: today and the next 14 days (BR-01)', () {
    final dates = bookableDates(DateTime.utc(2026, 12, 25, 9));
    expect(dates, hasLength(15));
    expect(apiDate(dates.first), '2026-12-25');
    expect(apiDate(dates.last), '2027-01-08');
  });

  test('newIdempotencyKey is a random version-4 UUID', () {
    final uuid = RegExp(
      r'^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$',
    );
    final a = newIdempotencyKey();
    expect(a, matches(uuid));
    expect(newIdempotencyKey(), isNot(a));
    expect(newIdempotencyKey(Random(1)), newIdempotencyKey(Random(1)));
  });

  group('BookingDraft', () {
    final service = sampleServices.first;
    final draft = BookingDraft(service: service, option: service.options.first);

    test('validateDraft lists what is missing', () {
      expect(validateDraft(draft), {
        DraftProblem.city,
        DraftProblem.district,
        DraftProblem.date,
        DraftProblem.time,
      });
      final complete = draft.copyWith(
        city: sampleCities.first,
        district: ' Al Mansak ',
        date: DateTime.utc(2026, 12, 5),
        time: '10:00',
      );
      expect(validateDraft(complete), isEmpty);
      expect(validateDraft(complete.copyWith(district: ' a ')), {
        DraftProblem.district,
      });
    });

    test(
      'toRequest matches CreateOrderRequest, leaving out blank optional text',
      () {
        final request = draft
            .copyWith(
              city: sampleCities.first,
              district: ' Al Mansak ',
              details: '  ',
              date: DateTime.utc(2026, 12, 5),
              time: '10:00',
              notes: ' Call first ',
            )
            .toRequest();
        expect(request, {
          'serviceOptionId': 'o-roof',
          'address': {'cityId': 'c-abha', 'district': 'Al Mansak'},
          'scheduledDate': '2026-12-05',
          'timeSlot': '10:00',
          'paymentMethod': 'CASH',
          'notes': 'Call first',
        });
      },
    );

    test('any change drops the idempotency key: it is a new attempt', () {
      final keyed = draft.withKey('k1');
      expect(keyed.idempotencyKey, 'k1');
      expect(keyed.copyWith(time: '12:00').idempotencyKey, isNull);
    });
  });

  test(
    'date chips keep Western digits in Arabic, like prices and times',
    () async {
      await initializeDateFormatting('ar');
      await initializeDateFormatting('en');
      expect(dayMonthLabel('ar', DateTime.utc(2026, 12, 5)), '5 ديسمبر');
      expect(dayMonthLabel('en', DateTime.utc(2026, 12, 5)), '5 December');
    },
  );
}
