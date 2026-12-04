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

    testWidgets('a new booking shows at the top of My Orders', (tester) async {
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
      await tapKey(tester, 'myOrdersButton');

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
          teamName: 'Cleaning team 1',
        ),
      ];
      await start(tester);
      go(tester, '/orders/o4');
      await tester.pumpAndSettle();

      expect(find.byKey(const Key('trackingTeam')), findsOneWidget);
      expect(find.text('Cleaning team 1'), findsOneWidget);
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
}

class _English extends LocaleNotifier {
  @override
  Locale build() => const Locale('en');
}
