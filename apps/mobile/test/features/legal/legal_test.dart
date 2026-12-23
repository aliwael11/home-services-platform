import 'dart:io';

import 'package:altamayoz_app/app.dart';
import 'package:altamayoz_app/core/providers.dart';
import 'package:altamayoz_app/features/auth/domain/app_user.dart';
import 'package:altamayoz_app/features/booking/presentation/booking_screen.dart';
import 'package:altamayoz_app/features/legal/legal_text.dart';
import 'package:flutter/services.dart';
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

class _English extends LocaleNotifier {
  @override
  Locale build() => const Locale('en');
}

LegalText _load(LegalPage page, String language) => LegalText.parse(
  File('assets/legal/${page.name}_$language.md').readAsStringSync(),
);

void main() {
  group('texts', () {
    for (final page in LegalPage.values) {
      test('${page.name}: Arabic and English match, block by block', () {
        final ar = _load(page, 'ar');
        final en = _load(page, 'en');
        expect(ar.updated, en.updated);
        expect(ar.blocks.map((b) => b.type), en.blocks.map((b) => b.type));
        expect(en.blocks, isNotEmpty);
      });
    }

    test('a text without a date is refused', () {
      expect(() => LegalText.parse('## Title'), throwsFormatException);
    });
  });

  group('screens', () {
    late FakeBackend backend;

    Future<void> start(WidgetTester tester) async {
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

    // The bundle caches a load started in one test's clock; the next test can't finish it.
    setUp(rootBundle.clear);

    /// Reading an asset is real I/O, which only runs inside `runAsync`.
    Future<void> settle(WidgetTester tester) async {
      for (var i = 0; i < 5; i++) {
        await tester.pump(const Duration(milliseconds: 100));
        await tester.runAsync(
          () => Future<void>.delayed(const Duration(milliseconds: 20)),
        );
      }
      await tester.pumpAndSettle();
    }

    testWidgets('login: both pages open, and the typed number stays', (
      tester,
    ) async {
      backend = FakeBackend();
      await start(tester);
      await tester.tap(find.byKey(const Key('homeLoginButton')));
      await tester.pumpAndSettle();
      await tester.enterText(find.byKey(const Key('phoneField')), '0551234');

      for (final (link, line) in [
        ('Privacy Policy', 'What we store'),
        ('Terms of Use', 'Prices and payment'),
      ]) {
        await tester.tapOnText(find.textRange.ofSubstring(link));
        await settle(tester);
        expect(find.text(line), findsOneWidget);
        expect(find.text('Last updated: 23 December 2026'), findsOneWidget);
        await tester.tap(find.byType(BackButtonIcon));
        await tester.pumpAndSettle();
        expect(find.text('0551234'), findsOneWidget);
      }
    });

    testWidgets('reading a page does not forget the booking to return to', (
      tester,
    ) async {
      backend = FakeBackend(user: _sara);
      await start(tester);
      await tester.tap(find.text(sampleServices.first.name.en));
      await tester.pumpAndSettle();
      await tester.tap(find.byKey(const Key('bookNowButton')));
      await tester.pumpAndSettle();

      await tester.tapOnText(find.textRange.ofSubstring('Privacy Policy'));
      await settle(tester);
      await tester.tap(find.byType(BackButtonIcon));
      await tester.pumpAndSettle();

      await tester.enterText(find.byKey(const Key('phoneField')), '0551234567');
      await tester.tap(find.byKey(const Key('sendCodeButton')));
      await tester.pumpAndSettle();
      await tester.enterText(find.byKey(const Key('otpField')), testCode);
      await tester.pumpAndSettle();
      expect(find.byType(BookingScreen), findsOneWidget);
    });

    testWidgets('account: both pages are listed', (tester) async {
      backend = FakeBackend(user: _sara, loggedIn: true);
      await start(tester);
      await tester.tap(find.byIcon(Icons.person_outline));
      await tester.pumpAndSettle();

      await tester.tap(find.byKey(const Key('termsTile')));
      await settle(tester);
      expect(find.text('Prices and payment'), findsOneWidget);
      await tester.tap(find.byType(BackButtonIcon));
      await tester.pumpAndSettle();
      await tester.tap(find.byKey(const Key('privacyTile')));
      await settle(tester);
      expect(find.text('What we store'), findsOneWidget);
    });
  });
}
