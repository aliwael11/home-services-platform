import 'package:altamayoz_app/app.dart';
import 'package:altamayoz_app/core/network/api_exception.dart';
import 'package:altamayoz_app/core/providers.dart';
import 'package:altamayoz_app/features/auth/domain/app_user.dart';
import 'package:altamayoz_app/features/booking/domain/booking.dart';
import 'package:altamayoz_app/features/booking/presentation/booking_screen.dart';
import 'package:altamayoz_app/features/booking/presentation/review_screen.dart';
import 'package:altamayoz_app/features/booking/presentation/success_screen.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';

import '../../helpers/fakes.dart';

const _sara = AppUser(
  id: 'u1',
  role: 'CUSTOMER',
  phone: '+966551234567',
  fullName: 'Sara',
  preferredLocale: 'en',
);

void main() {
  late FakeBackend backend;
  final tomorrow = apiDate(bookableDates()[1]);

  Future<void> start(WidgetTester tester) async {
    tester.view.physicalSize = const Size(1170, 2532);
    tester.view.devicePixelRatio = 3;
    addTearDown(tester.view.reset);
    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          ...fakeOverrides(backend),
          localeProvider.overrideWith(_English.new),
        ],
        child: const AlTamayozApp(),
      ),
    );
    await tester.pumpAndSettle();
  }

  Future<void> tapKey(WidgetTester tester, String key) async {
    final finder = find.byKey(Key(key));
    await tester.ensureVisible(finder);
    await tester.pumpAndSettle();
    await tester.tap(finder);
    await tester.pumpAndSettle();
  }

  Future<void> openBooking(WidgetTester tester) async {
    await tapKey(tester, 'service-water-tank-cleaning');
    await tapKey(tester, 'bookNowButton');
  }

  Future<void> fillDetails(WidgetTester tester, {String slot = '10:00'}) async {
    await tapKey(tester, 'cityField');
    await tester.tap(find.text('Abha').last);
    await tester.pumpAndSettle();
    await tester.enterText(find.byKey(const Key('districtField')), 'Al Mansak');
    await tapKey(tester, 'date-$tomorrow');
    await tapKey(tester, 'slot-$slot');
  }

  setUp(() {
    backend = FakeBackend(newUserLocale: 'en')
      ..user = _sara
      ..loggedIn = true;
  });

  testWidgets(
    'M6 → M7 → M8: books the selected option and shows the order number',
    (tester) async {
      await start(tester);
      await openBooking(tester);
      expect(find.byType(BookingScreen), findsOneWidget);

      await fillDetails(tester);
      await tester.enterText(find.byKey(const Key('notesField')), 'Call first');
      await tapKey(tester, 'continueBookingButton');

      expect(find.byType(ReviewScreen), findsOneWidget);
      expect(find.text('Abha — Al Mansak'), findsOneWidget);
      expect(find.text('Tomorrow, 10:00 AM'), findsOneWidget);
      expect(find.text('SAR 200'), findsOneWidget);

      await tapKey(tester, 'confirmOrderButton');

      expect(find.byType(SuccessScreen), findsOneWidget);
      expect(find.textContaining('TM-1001'), findsOneWidget);
      expect(backend.orderRequests.single.body, {
        'serviceOptionId': 'o-roof',
        'address': {'cityId': 'c-abha', 'district': 'Al Mansak'},
        'scheduledDate': tomorrow,
        'timeSlot': '10:00',
        'paymentMethod': 'CASH',
        'notes': 'Call first',
      });

      await tapKey(tester, 'backHomeButton');
      expect(find.text('Hello, Sara'), findsOneWidget);
    },
  );

  testWidgets('M6 shows what is missing and does not continue', (tester) async {
    await start(tester);
    await openBooking(tester);
    await tapKey(tester, 'continueBookingButton');

    expect(find.byType(ReviewScreen), findsNothing);
    expect(find.text('Choose a city'), findsWidgets);
    expect(
      find.text('Enter the district (2 to 100 characters)'),
      findsOneWidget,
    );
    expect(find.byKey(const Key('dateTimeError')), findsOneWidget);
  });

  testWidgets('unavailable slots are disabled (BR-02)', (tester) async {
    backend.fullSlots = {'08:00', '10:00'};
    await start(tester);
    await openBooking(tester);
    await fillDetails(tester, slot: '08:00'); // tap ignored
    await tapKey(tester, 'continueBookingButton');

    expect(find.byType(ReviewScreen), findsNothing);
    expect(find.byKey(const Key('dateTimeError')), findsOneWidget);
  });

  testWidgets(
    'network error on confirm: retry uses the same key, no duplicate',
    (tester) async {
      backend.bookingErrors.add(
        const ApiException(code: ApiException.networkError),
      );
      await start(tester);
      await openBooking(tester);
      await fillDetails(tester);
      await tapKey(tester, 'continueBookingButton');

      await tapKey(tester, 'confirmOrderButton');
      expect(
        find.text('No connection. Check your internet and try again.'),
        findsOneWidget,
      );
      expect(find.byType(ReviewScreen), findsOneWidget);

      await tapKey(tester, 'confirmOrderButton');
      expect(find.byType(SuccessScreen), findsOneWidget);

      final keys = backend.orderRequests.map((r) => r.key).toList();
      expect(keys, hasLength(2));
      expect(keys[0], keys[1]);
    },
  );

  testWidgets('too many orders waiting: the message says what to do (BR-09)', (
    tester,
  ) async {
    backend.bookingErrors.add(
      const ApiException(code: 'ORDER_TOO_MANY_NEW', status: 422),
    );
    await start(tester);
    await openBooking(tester);
    await fillDetails(tester);
    await tapKey(tester, 'continueBookingButton');
    await tapKey(tester, 'confirmOrderButton');

    expect(find.byType(ReviewScreen), findsOneWidget);
    expect(
      find.textContaining('5 orders waiting for confirmation'),
      findsOneWidget,
    );
  });

  testWidgets(
    'slot taken meanwhile: message, then a changed booking gets a new key',
    (tester) async {
      backend.bookingErrors.add(
        const ApiException(code: 'ORDER_SLOT_UNAVAILABLE', status: 422),
      );
      await start(tester);
      await openBooking(tester);
      await fillDetails(tester);
      await tapKey(tester, 'continueBookingButton');
      await tapKey(tester, 'confirmOrderButton');
      expect(
        find.text(
          'This time is no longer available. Go back and choose another.',
        ),
        findsOneWidget,
      );

      await tester.pageBack();
      await tester.pumpAndSettle();
      await tapKey(tester, 'slot-12:00');
      await tapKey(tester, 'continueBookingButton');
      await tapKey(tester, 'confirmOrderButton');

      expect(find.byType(SuccessScreen), findsOneWidget);
      final [first, second] = backend.orderRequests;
      expect(second.body['timeSlot'], '12:00');
      expect(second.key, isNot(first.key));
    },
  );

  testWidgets('guest: Book now → login → back to the same booking', (
    tester,
  ) async {
    backend
      ..loggedIn = false
      ..user = _sara;
    await start(tester);
    await openBooking(tester);

    expect(find.byKey(const Key('phoneField')), findsOneWidget);
    await tester.enterText(find.byKey(const Key('phoneField')), '0551234567');
    await tapKey(tester, 'sendCodeButton');
    await tester.enterText(find.byKey(const Key('otpField')), testCode);
    await tester.pumpAndSettle();

    expect(find.byType(BookingScreen), findsOneWidget);
    expect(find.text('Rooftop tank'), findsOneWidget);
  });

  testWidgets('guest who goes back to browsing is not sent to booking later', (
    tester,
  ) async {
    backend
      ..loggedIn = false
      ..user = _sara;
    await start(tester);
    await openBooking(tester);
    await tester.tap(find.byType(BackButtonIcon));
    await tester.pumpAndSettle();

    await tapKey(tester, 'homeLoginButton');
    await tester.enterText(find.byKey(const Key('phoneField')), '0551234567');
    await tapKey(tester, 'sendCodeButton');
    await tester.enterText(find.byKey(const Key('otpField')), testCode);
    await tester.pumpAndSettle();

    expect(find.byType(BookingScreen), findsNothing);
    expect(find.text('Hello, Sara'), findsOneWidget);
  });
}

class _English extends LocaleNotifier {
  @override
  Locale build() => const Locale('en');
}
