import 'package:altamayoz_app/app.dart';
import 'package:altamayoz_app/core/network/api_exception.dart';
import 'package:altamayoz_app/core/providers.dart';
import 'package:altamayoz_app/core/router/app_router.dart';
import 'package:altamayoz_app/features/auth/domain/app_user.dart';
import 'package:altamayoz_app/features/booking/domain/booking.dart';
import 'package:altamayoz_app/features/orders/domain/order.dart';
import 'package:altamayoz_app/features/orders/presentation/my_orders_screen.dart';
import 'package:altamayoz_app/features/orders/presentation/order_tracking_screen.dart';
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

  Future<void> openOrdersTab(WidgetTester tester) async {
    await tester.tap(find.text('My orders').last);
    await tester.pumpAndSettle();
  }

  void go(WidgetTester tester, String location) {
    final container = ProviderScope.containerOf(
      tester.element(find.byType(AlTamayozApp)),
    );
    container.read(routerProvider).go(location);
  }

  setUp(() {
    backend = FakeBackend(newUserLocale: 'en')
      ..user = _sara
      ..loggedIn = true
      ..orders = [
        sampleOrder(id: 'o3', number: 'TM-1003'),
        sampleOrder(id: 'o2', number: 'TM-1002', status: OrderStatus.onTheWay),
        sampleOrder(id: 'o1', number: 'TM-1001', status: OrderStatus.completed),
      ];
  });

  group('navigation', () {
    testWidgets('Orders tab → order → tracking → back to the list', (
      tester,
    ) async {
      await start(tester);
      await openOrdersTab(tester);
      expect(find.byType(MyOrdersScreen), findsOneWidget);

      await tapKey(tester, 'order-TM-1002');
      expect(find.byType(OrderTrackingScreen), findsOneWidget);
      expect(find.text('TM-1002'), findsOneWidget);

      await tester.tap(find.byKey(const Key('trackingBackButton')));
      await tester.pumpAndSettle();
      expect(find.byType(MyOrdersScreen), findsOneWidget);
      expect(find.byType(OrderTrackingScreen), findsNothing);
    });

    testWidgets('a link to /orders/{id} opens that order', (tester) async {
      await start(tester);
      go(tester, '/orders/o2');
      await tester.pumpAndSettle();

      expect(find.byType(OrderTrackingScreen), findsOneWidget);
      expect(find.text('TM-1002'), findsOneWidget);

      // With no page under it, back goes to the list instead of closing the app.
      await tester.tap(find.byKey(const Key('trackingBackButton')));
      await tester.pumpAndSettle();
      expect(find.byType(MyOrdersScreen), findsOneWidget);
    });

    testWidgets('guest: My Orders → login → back on My Orders', (tester) async {
      backend.loggedIn = false;
      await start(tester);
      await openOrdersTab(tester);

      expect(find.byKey(const Key('phoneField')), findsOneWidget);
      await tester.enterText(find.byKey(const Key('phoneField')), '0551234567');
      await tapKey(tester, 'sendCodeButton');
      await tester.enterText(find.byKey(const Key('otpField')), testCode);
      await tester.pumpAndSettle();

      expect(find.byType(MyOrdersScreen), findsOneWidget);
      expect(find.byKey(const Key('order-TM-1003')), findsOneWidget);
    });

    testWidgets('a new booking: "Track order" opens it, back shows it on top '
        'of My Orders (US-25)', (tester) async {
      await start(tester);
      await openOrdersTab(tester); // loads the list before the booking
      await tester.tap(find.text('Home').last);
      await tester.pumpAndSettle();

      await tapKey(tester, 'service-water-tank-cleaning');
      await tapKey(tester, 'bookNowButton');
      await tapKey(tester, 'cityField');
      await tester.tap(find.text('Abha').last);
      await tester.pumpAndSettle();
      await tester.enterText(
        find.byKey(const Key('districtField')),
        'Al Mansak',
      );
      await tapKey(tester, 'date-${apiDate(bookableDates()[1])}');
      await tapKey(tester, 'slot-10:00');
      await tapKey(tester, 'continueBookingButton');
      await tapKey(tester, 'confirmOrderButton');
      await tapKey(tester, 'trackOrderButton');

      expect(find.byType(OrderTrackingScreen), findsOneWidget);
      expect(find.text('TM-1004'), findsOneWidget);

      await tapKey(tester, 'trackingBackButton');
      expect(find.byType(MyOrdersScreen), findsOneWidget);
      final cards = find.byWidgetPredicate(
        (w) =>
            w.key is ValueKey<String> &&
            (w.key! as ValueKey<String>).value.startsWith('order-TM-'),
      );
      expect(
        (tester.widget(cards.first).key! as ValueKey<String>).value,
        'order-TM-1004',
      );
    });
  });

  group('M9 my orders', () {
    testWidgets('shows the newer status seen on the order screen (#118)', (
      tester,
    ) async {
      await start(tester);
      await openOrdersTab(tester);
      expect(find.text('Confirmed'), findsNothing);

      // The admin confirms the order after the list was loaded.
      backend.orders[0] = sampleOrder(
        id: 'o3',
        number: 'TM-1003',
        status: OrderStatus.confirmed,
      );
      await tapKey(tester, 'order-TM-1003');
      await tapKey(tester, 'trackingBackButton');

      expect(find.byType(MyOrdersScreen), findsOneWidget);
      expect(find.text('Confirmed'), findsOneWidget);
      expect(find.text('New'), findsNothing);
      expect(find.byKey(const Key('order-TM-1002')), findsOneWidget);
    });

    testWidgets('Current shows active orders, Past the finished ones', (
      tester,
    ) async {
      await start(tester);
      await openOrdersTab(tester);

      expect(find.byKey(const Key('order-TM-1003')), findsOneWidget);
      expect(find.byKey(const Key('order-TM-1002')), findsOneWidget);
      expect(find.byKey(const Key('order-TM-1001')), findsNothing);
      expect(find.text('New'), findsOneWidget);
      expect(find.text('On the way'), findsOneWidget);

      await tapKey(tester, 'ordersTabPast');
      expect(find.byKey(const Key('order-TM-1001')), findsOneWidget);
      expect(find.byKey(const Key('order-TM-1003')), findsNothing);
      expect(find.text('Completed'), findsOneWidget);
    });

    testWidgets('no orders yet', (tester) async {
      backend.orders = [];
      await start(tester);
      await openOrdersTab(tester);
      expect(find.text('No current orders'), findsOneWidget);
    });

    testWidgets('a failed load can be retried', (tester) async {
      backend.nextOrdersError = const ApiException(
        code: ApiException.networkError,
      );
      await start(tester);
      await openOrdersTab(tester);
      expect(find.byKey(const Key('order-TM-1003')), findsNothing);

      await tapKey(tester, 'ordersRetryButton');
      expect(find.byKey(const Key('order-TM-1003')), findsOneWidget);
    });

    testWidgets(
      'a failed pull to refresh keeps the list and says why (TP-70)',
      (tester) async {
        await start(tester);
        await openOrdersTab(tester);
        backend.nextOrdersError = const ApiException(
          code: ApiException.networkError,
        );

        await tester.fling(
          find.byKey(const Key('order-TM-1003')),
          const Offset(0, 400),
          1000,
        );
        await tester.pumpAndSettle();

        expect(find.byKey(const Key('order-TM-1003')), findsOneWidget);
        expect(
          find.text('No connection. Check your internet and try again.'),
          findsOneWidget,
        );

        await tester.tap(find.text('Try again'));
        await tester.pumpAndSettle();
        expect(find.byKey(const Key('refreshFailedSnackBar')), findsNothing);
        expect(find.byKey(const Key('order-TM-1003')), findsOneWidget);
      },
    );
  });

  group('M10 tracking', () {
    testWidgets('shows the steps reached, with their times', (tester) async {
      await start(tester);
      go(tester, '/orders/o2');
      await tester.pumpAndSettle();

      // Reached at 09:15, 09:25 and 09:35 Riyadh time; the rest are still ahead.
      expect(find.byKey(const Key('step-NEW-done')), findsOneWidget);
      expect(find.byKey(const Key('step-CONFIRMED-done')), findsOneWidget);
      expect(find.byKey(const Key('step-ON_THE_WAY-current')), findsOneWidget);
      expect(find.byKey(const Key('step-IN_PROGRESS-todo')), findsOneWidget);
      expect(find.text('9:15 AM'), findsOneWidget);
      expect(find.text('9:35 AM'), findsOneWidget);
      expect(find.text('Abha — Al Mansak'), findsOneWidget);
      // No team was assigned to this sample order.
      expect(find.byKey(const Key('trackingTeam')), findsNothing);
      // Only NEW orders can be cancelled (BR-05).
      expect(find.byKey(const Key('cancelOrderButton')), findsNothing);
    });

    testWidgets('shows the team once an admin assigned one (US-14)', (
      tester,
    ) async {
      backend.orders = [
        sampleOrder(
          id: 'o4',
          number: 'TM-1004',
          status: OrderStatus.confirmed,
          team: const OrderTeam(name: 'Cleaning team 1'),
        ),
      ];
      await start(tester);
      go(tester, '/orders/o4');
      await tester.pumpAndSettle();

      expect(find.byKey(const Key('trackingTeam')), findsOneWidget);
      expect(find.text('Cleaning team 1'), findsOneWidget);
      // No number (US-29): nothing to call.
      expect(find.byKey(const Key('callTeamButton')), findsNothing);
    });

    testWidgets('a cancelled order shows "Cancelled" and the reason', (
      tester,
    ) async {
      backend.orders = [
        sampleOrder(
          id: 'o9',
          number: 'TM-1009',
          status: OrderStatus.cancelled,
          cancellationReason: 'Travelling',
          history: [
            StatusChange(
              from: null,
              to: OrderStatus.newOrder,
              changedAt: DateTime.utc(2026, 12, 4, 6, 15),
            ),
            StatusChange(
              from: OrderStatus.newOrder,
              to: OrderStatus.cancelled,
              changedAt: DateTime.utc(2026, 12, 4, 7),
              reason: 'Travelling',
            ),
          ],
        ),
      ];
      await start(tester);
      go(tester, '/orders/o9');
      await tester.pumpAndSettle();

      expect(find.byKey(const Key('step-CANCELLED-current')), findsOneWidget);
      expect(find.byKey(const Key('step-CONFIRMED-todo')), findsNothing);
      expect(find.text('Reason: Travelling'), findsOneWidget);
    });

    testWidgets('an unknown order shows an error', (tester) async {
      await start(tester);
      go(tester, '/orders/nope');
      await tester.pumpAndSettle();
      expect(find.byKey(const Key('ordersRetryButton')), findsOneWidget);
    });
  });

  group('US-29 team card', () {
    const team = OrderTeam(
      name: 'Cleaning team 1',
      phone: '+966500000101',
      averageRating: 4.9,
      ratingCount: 12,
    );

    Future<void> open(WidgetTester tester) async {
      backend.orders = [
        sampleOrder(
          id: 'o2',
          number: 'TM-1002',
          status: OrderStatus.onTheWay,
          team: team,
        ),
      ];
      await start(tester);
      go(tester, '/orders/o2');
      await tester.pumpAndSettle();
    }

    testWidgets('shows the rating, and calls the number', (tester) async {
      await open(tester);
      expect(find.text('4.9'), findsOneWidget);
      await tapKey(tester, 'callTeamButton');
      expect(backend.dialer.called, ['+966500000101']);
      expect(find.byType(SnackBar), findsNothing);
    });

    testWidgets('a device that cannot call shows the number instead', (
      tester,
    ) async {
      backend.dialer.works = false;
      await open(tester);
      await tapKey(tester, 'callTeamButton');
      expect(find.textContaining('0500000101'), findsOneWidget);
    });

    for (final locale in ['ar', 'en']) {
      testWidgets('fits a small phone with double text ($locale)', (
        tester,
      ) async {
        await open(tester);
        final container = ProviderScope.containerOf(
          tester.element(find.byType(AlTamayozApp)),
        );
        container.read(localeProvider.notifier).set(Locale(locale));
        tester.view.physicalSize = const Size(960, 1704); // 320 × 568
        tester.platformDispatcher.textScaleFactorTestValue = 2;
        addTearDown(tester.platformDispatcher.clearTextScaleFactorTestValue);
        await tester.pumpAndSettle();
        await tester.scrollUntilVisible(
          find.byKey(const Key('callTeamButton')),
          100,
          scrollable: find.byType(Scrollable).first,
        );
        expect(tester.takeException(), isNull);
        await tapKey(tester, 'callTeamButton');
        expect(backend.dialer.called, hasLength(1));
      });
    }
  });

  group('US-11 cancel', () {
    testWidgets('cancel a new order with a reason, after confirming', (
      tester,
    ) async {
      await start(tester);
      await openOrdersTab(tester);
      await tapKey(tester, 'order-TM-1003');

      await tapKey(tester, 'cancelOrderButton');
      // Dismissing the dialog changes nothing.
      await tapKey(tester, 'keepOrderButton');
      expect(backend.cancelRequests, isEmpty);

      await tapKey(tester, 'cancelOrderButton');
      await tester.enterText(
        find.byKey(const Key('cancelReasonField')),
        'Travelling',
      );
      await tapKey(tester, 'confirmCancelButton');

      expect(backend.cancelRequests.single, (id: 'o3', reason: 'Travelling'));
      expect(find.byKey(const Key('step-CANCELLED-current')), findsOneWidget);
      expect(find.byKey(const Key('cancelOrderButton')), findsNothing);

      // The list moved it to Past.
      await tester.tap(find.byKey(const Key('trackingBackButton')));
      await tester.pumpAndSettle();
      expect(find.byKey(const Key('order-TM-1003')), findsNothing);
      await tapKey(tester, 'ordersTabPast');
      expect(find.byKey(const Key('order-TM-1003')), findsOneWidget);
    });

    testWidgets('if the order moved on meanwhile, says so and refreshes', (
      tester,
    ) async {
      await start(tester);
      go(tester, '/orders/o3');
      await tester.pumpAndSettle();

      // An admin confirms it while the customer looks at the screen.
      backend.orders[0] = sampleOrder(
        id: 'o3',
        number: 'TM-1003',
        status: OrderStatus.confirmed,
      );
      await tapKey(tester, 'cancelOrderButton');
      await tapKey(tester, 'confirmCancelButton');

      expect(
        find.text('This order can no longer be cancelled.'),
        findsOneWidget,
      );
      expect(find.byKey(const Key('step-CONFIRMED-current')), findsOneWidget);
      expect(find.byKey(const Key('cancelOrderButton')), findsNothing);
    });
  });

  group('US-21 rating', () {
    Finder filledStars() => find.descendant(
      of: find.byKey(const Key('yourRating')),
      matching: find.byIcon(Icons.star_rounded),
    );

    /// The rating card is below the order details.
    Future<void> showRating(WidgetTester tester) => tester.scrollUntilVisible(
      find.byKey(const Key('yourRating')),
      200,
      scrollable: find.byType(Scrollable).first,
    );

    testWidgets('rate a completed order: stars required, comment optional', (
      tester,
    ) async {
      await start(tester);
      go(tester, '/orders/o1');
      await tester.pumpAndSettle();

      // Only a completed order offers it, and nothing to cancel.
      expect(find.byKey(const Key('cancelOrderButton')), findsNothing);
      await tapKey(tester, 'rateOrderButton');
      expect(find.text('How was your experience?'), findsOneWidget);
      expect(find.text('Water tank cleaning • TM-1001'), findsOneWidget);

      // No stars yet: can't send.
      final send = find.byKey(const Key('sendRatingButton'));
      expect(tester.widget<FilledButton>(send).onPressed, isNull);

      await tapKey(tester, 'star-5');
      await tapKey(tester, 'star-4'); // changed their mind
      await tester.enterText(
        find.byKey(const Key('rateCommentField')),
        '  On time and very tidy ',
      );
      await tapKey(tester, 'sendRatingButton');

      expect(backend.rateRequests.single, (
        id: 'o1',
        stars: 4,
        comment: '  On time and very tidy ',
      ));
      expect(find.text('Thanks for your rating'), findsOneWidget);
      // The details now show the rating instead of the button.
      expect(find.byKey(const Key('rateOrderButton')), findsNothing);
      await showRating(tester);
      expect(find.text('On time and very tidy'), findsOneWidget);
      expect(filledStars(), findsNWidgets(4));
      final semantics = tester.ensureSemantics();
      await tester.pump();
      expect(find.bySemanticsLabel(RegExp('4 of 5 stars')), findsOneWidget);
      semantics.dispose();
    });

    testWidgets('closing the sheet sends nothing', (tester) async {
      await start(tester);
      go(tester, '/orders/o1');
      await tester.pumpAndSettle();

      await tapKey(tester, 'rateOrderButton');
      await tapKey(tester, 'star-3');
      await tester.tapAt(const Offset(20, 20)); // outside the sheet
      await tester.pumpAndSettle();

      expect(backend.rateRequests, isEmpty);
      expect(find.byKey(const Key('rateOrderButton')), findsOneWidget);
    });

    testWidgets('active orders cannot be rated', (tester) async {
      await start(tester);
      go(tester, '/orders/o2');
      await tester.pumpAndSettle();
      expect(find.byKey(const Key('rateOrderButton')), findsNothing);
      expect(find.byKey(const Key('yourRating')), findsNothing);
    });

    testWidgets('already rated on another device: says so and shows it', (
      tester,
    ) async {
      await start(tester);
      go(tester, '/orders/o1');
      await tester.pumpAndSettle();

      backend.orders[2] = sampleOrder(
        id: 'o1',
        number: 'TM-1001',
        status: OrderStatus.completed,
        rating: Rating(stars: 2, createdAt: DateTime.utc(2026, 12, 4, 9)),
      );
      await tapKey(tester, 'rateOrderButton');
      await tapKey(tester, 'star-5');
      await tapKey(tester, 'sendRatingButton');

      expect(find.text('You already rated this order.'), findsOneWidget);
      await showRating(tester);
      expect(filledStars(), findsNWidgets(2));
      expect(find.byKey(const Key('rateOrderButton')), findsNothing);
    });
  });
}

class _English extends LocaleNotifier {
  @override
  Locale build() => const Locale('en');
}
