import 'package:altamayoz_app/app.dart';
import 'package:altamayoz_app/core/providers.dart';
import 'package:altamayoz_app/features/auth/domain/app_user.dart';
import 'package:altamayoz_app/features/booking/data/map_picker.dart';
import 'package:altamayoz_app/features/booking/domain/booking.dart';
import 'package:altamayoz_app/features/booking/presentation/map_screen.dart';
import 'package:altamayoz_app/features/booking/presentation/success_screen.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';

import '../../helpers/fakes.dart';

/// US-07: the pin on the map.
void main() {
  const home = GeoPoint(18.2164, 42.5153);
  late FakeBackend backend;

  Future<void> tapKey(WidgetTester tester, String key) async {
    final finder = find.byKey(Key(key));
    await tester.ensureVisible(finder);
    await tester.pumpAndSettle();
    await tester.tap(finder);
    await tester.pumpAndSettle();
  }

  Future<void> openBooking(WidgetTester tester, {double textScale = 1}) async {
    tester.view.physicalSize = const Size(1170, 2532);
    tester.view.devicePixelRatio = 3;
    tester.platformDispatcher.textScaleFactorTestValue = textScale;
    addTearDown(tester.view.reset);
    addTearDown(tester.platformDispatcher.clearTextScaleFactorTestValue);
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
    await tapKey(tester, 'service-water-tank-cleaning');
    await tapKey(tester, 'bookNowButton');
  }

  Future<void> chooseAbha(WidgetTester tester) async {
    await tapKey(tester, 'cityField');
    await tester.tap(find.text('Abha').last);
    await tester.pumpAndSettle();
  }

  Future<void> pin(WidgetTester tester, GeoPoint place) async {
    await tapKey(tester, 'pickOnMapButton');
    backend.map.place = place;
    await tapKey(tester, 'confirmPinButton');
  }

  Future<Map<String, Object?>> bookAndReadAddress(WidgetTester tester) async {
    await tester.enterText(find.byKey(const Key('districtField')), 'Al Mansak');
    await tapKey(tester, 'date-${apiDate(bookableDates()[1])}');
    await tapKey(tester, 'slot-10:00');
    await tapKey(tester, 'continueBookingButton');
    await tapKey(tester, 'confirmOrderButton');
    expect(find.byType(SuccessScreen), findsOneWidget);
    return backend.orderRequests.single.body['address']!
        as Map<String, Object?>;
  }

  setUp(() {
    backend = FakeBackend(newUserLocale: 'en')
      ..user = const AppUser(
        id: 'u1',
        role: 'CUSTOMER',
        phone: '+966551234567',
        fullName: 'Sara',
        preferredLocale: 'en',
      )
      ..loggedIn = true;
  });

  testWidgets('opens on the chosen city, and the pin goes with the order', (
    tester,
  ) async {
    await openBooking(tester);
    await chooseAbha(tester);
    await pin(tester, home);

    expect(backend.map.openedAt, sampleCities.first.center);
    expect(find.byKey(const Key('pinPreview')), findsOneWidget);
    expect(find.byKey(const Key('pinFarWarning')), findsNothing);
    expect(await bookAndReadAddress(tester), {
      'cityId': 'c-abha',
      'district': 'Al Mansak',
      'latitude': 18.2164,
      'longitude': 42.5153,
    });
    expect(backend.map.locationRequests, 0); // never without asking for it
  });

  testWidgets('change starts from the pin; back keeps it; remove drops it', (
    tester,
  ) async {
    await openBooking(tester);
    await chooseAbha(tester);
    await pin(tester, home);

    await tapKey(tester, 'changePinButton');
    expect(backend.map.openedAt, home);
    backend.map.place = const GeoPoint(18.3, 42.6);
    await tester.pageBack();
    await tester.pumpAndSettle();
    await tapKey(tester, 'changePinButton');
    expect(backend.map.openedAt, home);
    await tapKey(tester, 'confirmPinButton'); // unchanged is fine now

    await tapKey(tester, 'removePinButton');
    expect(find.byKey(const Key('pickOnMapButton')), findsOneWidget);
    expect(await bookAndReadAddress(tester), {
      'cityId': 'c-abha',
      'district': 'Al Mansak',
    });
  });

  testWidgets('confirming without moving the map is not a home', (
    tester,
  ) async {
    await openBooking(tester);
    await tapKey(tester, 'pickOnMapButton');
    await tapKey(tester, 'confirmPinButton');
    expect(find.byType(MapScreen), findsOneWidget);
    expect(find.byType(SnackBar), findsOneWidget);
  });

  testWidgets('"My current location" moves the map', (tester) async {
    await openBooking(tester);
    await tapKey(tester, 'pickOnMapButton');
    await tapKey(tester, 'myLocationButton');
    expect(backend.map.place, backend.map.here);
  });

  testWidgets('without permission, booking still works', (tester) async {
    backend.map.problem = LocationProblem.denied;
    await openBooking(tester);
    await chooseAbha(tester);
    await tapKey(tester, 'pickOnMapButton');
    await tapKey(tester, 'myLocationButton');
    expect(find.textContaining("You haven't allowed"), findsOneWidget);

    await tester.pageBack();
    await tester.pumpAndSettle();
    expect(await bookAndReadAddress(tester), {
      'cityId': 'c-abha',
      'district': 'Al Mansak',
    });
  });

  testWidgets('a pin far from the city asks to check it', (tester) async {
    await openBooking(tester);
    await chooseAbha(tester);
    await pin(tester, const GeoPoint(24.7136, 46.6753)); // Riyadh
    expect(
      find.text('The pin is far from Abha. Check it before you continue.'),
      findsOneWidget,
    );
  });

  testWidgets('no map on this phone: no button', (tester) async {
    backend.map.available = false;
    await openBooking(tester);
    expect(find.byKey(const Key('pickOnMapButton')), findsNothing);
  });

  testWidgets('fits with double-size text', (tester) async {
    await openBooking(tester, textScale: 2);
    await pin(tester, home);
    expect(find.byKey(const Key('pinPreview')), findsOneWidget);
  });

  group('GeoPoint and the draft', () {
    test('kmTo: Abha to Khamis Mushait is about 26 km', () {
      const abha = GeoPoint(18.216, 42.504);
      expect(abha.kmTo(const GeoPoint(18.3, 42.733)), closeTo(25.9, 0.5));
      expect(abha.kmTo(abha), 0);
    });

    test('City reads a missing or null center', () {
      final json = {
        'id': 'c',
        'name': {'ar': 'أ', 'en': 'A'},
      };
      expect(City.fromJson(json).center, isNull);
      expect(City.fromJson({...json, 'center': null}).center, isNull);
      expect(
        City.fromJson({
          ...json,
          'center': {'latitude': 20, 'longitude': 42.6},
        }).center,
        const GeoPoint(20, 42.6),
      );
    });

    test('a new pin is a new booking attempt', () {
      final s = sampleServices.first;
      final draft = BookingDraft(
        service: s,
        option: s.options.first,
      ).withKey('k');
      expect(draft.copyWith(pin: home).idempotencyKey, isNull);
      expect(draft.copyWith(pin: home).withKey('k').pin, home);
      expect(draft.copyWith(pin: home).copyWith(pin: null).pin, isNull);
    });
  });

  group('AppleMapPicker', () {
    const channel = MethodChannel('altamayoz/location');
    final messenger =
        TestDefaultBinaryMessengerBinding.instance.defaultBinaryMessenger;
    tearDown(() => messenger.setMockMethodCallHandler(channel, null));

    test('rounds to six decimals, as the database stores', () async {
      messenger.setMockMethodCallHandler(
        channel,
        (_) async => {'latitude': 18.21641234567, 'longitude': 42.5},
      );
      expect(
        await const AppleMapPicker().currentLocation(),
        const GeoPoint(18.216412, 42.5),
      );
    });

    for (final (code, problem) in [
      ('denied', LocationProblem.denied),
      ('unavailable', LocationProblem.unavailable),
    ]) {
      test('$code becomes $problem', () {
        messenger.setMockMethodCallHandler(
          channel,
          (_) async => throw PlatformException(code: code),
        );
        expect(const AppleMapPicker().currentLocation(), throwsA(problem));
      });
    }
  });
}

class _English extends LocaleNotifier {
  @override
  Locale build() => const Locale('en');
}
