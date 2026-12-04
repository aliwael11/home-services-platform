import 'package:altamayoz_app/app.dart';
import 'package:altamayoz_app/core/providers.dart';
import 'package:altamayoz_app/features/auth/application/auth_controller.dart';
import 'package:altamayoz_app/features/auth/domain/app_user.dart';
import 'package:altamayoz_app/features/notifications/data/devices_repository.dart';
import 'package:altamayoz_app/features/orders/domain/order.dart';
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

const _statusTap = {
  'type': 'ORDER_STATUS',
  'orderId': 'o2',
  'status': 'ON_THE_WAY',
};

/// US-20 on the phone: device registration, notification taps, live refresh.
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

  setUp(() {
    backend = FakeBackend(newUserLocale: 'en')
      ..user = _sara
      ..loggedIn = true
      ..orders = [
        sampleOrder(id: 'o3', number: 'TM-1003'),
        sampleOrder(id: 'o2', number: 'TM-1002', status: OrderStatus.confirmed),
      ];
  });

  group('device registration', () {
    testWidgets('a logged-in customer registers this phone once', (
      tester,
    ) async {
      await start(tester);
      expect(backend.push.permissionRequests, 1);
      expect(backend.registeredDevices, ['apns-token-1']);
    });

    testWidgets('a new token from the OS is registered again', (tester) async {
      await start(tester);
      backend.push.rotateToken('apns-token-2');
      await tester.pumpAndSettle();
      expect(backend.registeredDevices, ['apns-token-1', 'apns-token-2']);
    });

    testWidgets('notifications not allowed: nothing is registered', (
      tester,
    ) async {
      backend.push.granted = false;
      await start(tester);
      expect(backend.push.permissionRequests, 1);
      expect(backend.registeredDevices, isEmpty);
    });

    testWidgets('a guest is not asked and nothing is registered', (
      tester,
    ) async {
      backend.loggedIn = false;
      await start(tester);
      expect(backend.push.permissionRequests, 0);
      backend.push.rotateToken('apns-token-2');
      await tester.pumpAndSettle();
      expect(backend.registeredDevices, isEmpty);
    });

    testWidgets('logout sends this phone\'s token, so pushes stop', (
      tester,
    ) async {
      await start(tester);
      final container = ProviderScope.containerOf(
        tester.element(find.byType(AlTamayozApp)),
      );
      await container.read(authControllerProvider.notifier).logout();
      await tester.pumpAndSettle();
      expect(backend.logoutDeviceTokens, ['apns-token-1']);

      // A token the OS gives after logout is not registered again.
      backend.push.rotateToken('apns-token-2');
      await tester.pumpAndSettle();
      expect(backend.registeredDevices, ['apns-token-1']);
    });

    testWidgets('notifications not allowed: logout sends no token', (
      tester,
    ) async {
      backend.push.granted = false;
      await start(tester);
      final container = ProviderScope.containerOf(
        tester.element(find.byType(AlTamayozApp)),
      );
      await container.read(authControllerProvider.notifier).logout();
      await tester.pumpAndSettle();
      expect(backend.logoutDeviceTokens, [null]);
    });

    test('the platform is named like the API enum', () {
      expect(DevicesRepository.platformName(TargetPlatform.iOS), 'IOS');
      expect(DevicesRepository.platformName(TargetPlatform.android), 'ANDROID');
    });
  });

  group('tapping a notification', () {
    testWidgets('opens the order while the app runs', (tester) async {
      await start(tester);
      backend.push.tap(_statusTap);
      await tester.pumpAndSettle();
      expect(find.byType(OrderTrackingScreen), findsOneWidget);
      expect(find.text('TM-1002'), findsWidgets);
    });

    testWidgets('opens the order when the tap started the app', (tester) async {
      backend.push.launchTap = _statusTap;
      await start(tester);
      expect(find.byType(OrderTrackingScreen), findsOneWidget);
      expect(find.text('TM-1002'), findsWidgets);
    });

    testWidgets('logged out: asks to log in first', (tester) async {
      backend.loggedIn = false;
      backend.push.launchTap = _statusTap;
      await start(tester);
      expect(find.byKey(const Key('phoneField')), findsOneWidget);
    });

    testWidgets('other notifications do not move the user', (tester) async {
      await start(tester);
      backend.push.tap({'type': 'PROMO'});
      await tester.pumpAndSettle();
      expect(find.byType(OrderTrackingScreen), findsNothing);
    });
  });

  testWidgets('a notification while the order is open refreshes it', (
    tester,
  ) async {
    backend.push.launchTap = _statusTap;
    await start(tester);
    expect(find.byKey(const Key('step-CONFIRMED-current')), findsOneWidget);

    // The admin marks it "on the way"; the push arrives while the screen is open.
    backend.orders[1] = sampleOrder(
      id: 'o2',
      number: 'TM-1002',
      status: OrderStatus.onTheWay,
    );
    backend.push.message(_statusTap);
    await tester.pumpAndSettle();
    expect(find.byKey(const Key('step-ON_THE_WAY-current')), findsOneWidget);
  });
}

class _English extends LocaleNotifier {
  @override
  Locale build() => const Locale('en');
}
