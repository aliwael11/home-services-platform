import 'package:altamayoz_app/app.dart';
import 'package:altamayoz_app/core/network/api_exception.dart';
import 'package:altamayoz_app/core/providers.dart';
import 'package:altamayoz_app/features/auth/domain/app_user.dart';
import 'package:altamayoz_app/features/home/presentation/home_screen.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';

import 'helpers/fakes.dart';

const _ahmedEn = AppUser(
  id: 'u1',
  role: 'CUSTOMER',
  phone: '+966551234567',
  fullName: 'Ahmed Alqahtani',
  preferredLocale: 'en',
);

const _ahmed = AppUser(
  id: 'u1',
  role: 'CUSTOMER',
  phone: '+966551234567',
  fullName: 'Ahmed Alqahtani',
  preferredLocale: 'ar',
);

void main() {
  late FakeBackend backend;

  Future<void> start(WidgetTester tester, {Locale? locale}) async {
    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          ...fakeOverrides(backend),
          if (locale != null)
            localeProvider.overrideWith(() => _FixedLocale(locale)),
        ],
        child: const AlTamayozApp(),
      ),
    );
    await tester.pumpAndSettle();
  }

  Future<void> enterPhoneAndCode(WidgetTester tester, String code) async {
    await tester.tap(find.byKey(const Key('homeLoginButton')));
    await tester.pumpAndSettle();
    await tester.enterText(find.byKey(const Key('phoneField')), '0551234567');
    await tester.tap(find.byKey(const Key('sendCodeButton')));
    await tester.pumpAndSettle();
    await tester.enterText(find.byKey(const Key('otpField')), code);
    await tester.pumpAndSettle();
  }

  setUp(() => backend = FakeBackend(newUserLocale: 'en'));

  group('logged out', () {
    testWidgets('starts on home as a guest, in Arabic and right-to-left', (
      tester,
    ) async {
      await start(tester);

      expect(find.byType(HomeScreen), findsOneWidget);
      expect(find.text('أهلاً بك'), findsOneWidget);
      expect(find.text('تنظيف وتعقيم الخزانات'), findsOneWidget);
      final direction = Directionality.of(
        tester.element(find.text('أهلاً بك')),
      );
      expect(direction, TextDirection.rtl);
    });

    testWidgets('orders and account tabs ask a guest to log in', (
      tester,
    ) async {
      await start(tester, locale: const Locale('en'));
      await tester.tap(find.byIcon(Icons.receipt_long_outlined));
      await tester.pumpAndSettle();
      expect(find.byKey(const Key('phoneField')), findsOneWidget);

      // The back arrow returns to browsing.
      await tester.tap(find.byType(BackButtonIcon));
      await tester.pumpAndSettle();
      expect(find.byType(HomeScreen), findsOneWidget);

      await tester.tap(find.byIcon(Icons.person_outline));
      await tester.pumpAndSettle();
      expect(find.byKey(const Key('phoneField')), findsOneWidget);
    });

    testWidgets('rejects an invalid number without calling the API', (
      tester,
    ) async {
      await start(tester, locale: const Locale('en'));
      await tester.tap(find.byKey(const Key('homeLoginButton')));
      await tester.pumpAndSettle();
      await tester.enterText(find.byKey(const Key('phoneField')), '0112345678');
      await tester.tap(find.byKey(const Key('sendCodeButton')));
      await tester.pumpAndSettle();

      expect(find.text('Enter a valid Saudi mobile number'), findsOneWidget);
      expect(backend.requestedOtps, isEmpty);
    });

    testWidgets('new customer: phone → code → name → home', (tester) async {
      await start(tester, locale: const Locale('en'));
      await enterPhoneAndCode(tester, testCode);

      expect(backend.requestedOtps, ['0551234567']);
      expect(find.text("What's your name?"), findsOneWidget);

      await tester.enterText(
        find.byKey(const Key('fullNameField')),
        '  Sara Alasiri ',
      );
      await tester.tap(find.byKey(const Key('saveNameButton')));
      await tester.pumpAndSettle();

      expect(backend.user!.fullName, 'Sara Alasiri');
      expect(find.byType(HomeScreen), findsOneWidget);
      expect(find.text('Hello, Sara'), findsOneWidget);
    });

    testWidgets('logs in with the digits of an Arabic keyboard', (
      tester,
    ) async {
      backend.user = _ahmedEn;
      await start(tester, locale: const Locale('en'));
      await tester.tap(find.byKey(const Key('homeLoginButton')));
      await tester.pumpAndSettle();
      await tester.enterText(find.byKey(const Key('phoneField')), '٠٥٥١٢٣٤٥٦٧');
      await tester.tap(find.byKey(const Key('sendCodeButton')));
      await tester.pumpAndSettle();
      await tester.enterText(find.byKey(const Key('otpField')), '١٢٣٤٥٦');
      await tester.pumpAndSettle();

      expect(backend.requestedOtps, ['0551234567']);
      expect(find.text('Hello, Ahmed'), findsOneWidget);
    });

    testWidgets('returning customer goes straight home', (tester) async {
      backend.user = _ahmedEn;
      await start(tester, locale: const Locale('en'));
      await enterPhoneAndCode(tester, testCode);

      expect(find.text('Hello, Ahmed'), findsOneWidget);
    });

    testWidgets('a wrong code shows an error and stays on the code screen', (
      tester,
    ) async {
      await start(tester, locale: const Locale('en'));
      await enterPhoneAndCode(tester, '000000');

      expect(find.byKey(const Key('otpError')), findsOneWidget);
      expect(find.text('The code is wrong or has expired'), findsOneWidget);
      expect(backend.loggedIn, isFalse);
    });

    testWidgets('resend is available only after 60 seconds', (tester) async {
      await start(tester, locale: const Locale('en'));
      await enterPhoneAndCode(tester, '');
      expect(find.byKey(const Key('resendButton')), findsNothing);

      await tester.pump(const Duration(seconds: 61));
      await tester.tap(find.byKey(const Key('resendButton')));
      await tester.pumpAndSettle();

      expect(backend.requestedOtps, hasLength(2));
      expect(find.byKey(const Key('resendButton')), findsNothing);
    });
  });

  group('logged in', () {
    setUp(() {
      backend
        ..user = _ahmed
        ..loggedIn = true;
    });

    testWidgets('restores the session and opens home', (tester) async {
      await start(tester);
      expect(find.byType(HomeScreen), findsOneWidget);
    });

    testWidgets('offline at launch: shows a retry button', (tester) async {
      backend.nextError = const ApiException(code: ApiException.networkError);
      backend.user = _ahmedEn;
      await start(tester, locale: const Locale('en'));

      await tester.tap(find.byKey(const Key('retryButton')));
      await tester.pumpAndSettle();
      expect(find.byType(HomeScreen), findsOneWidget);
    });

    testWidgets('account: change the language to English', (tester) async {
      await start(tester);
      await tester.tap(find.byIcon(Icons.person_outline));
      await tester.pumpAndSettle();
      expect(find.text('+966 55 123 4567'), findsOneWidget);

      await tester.tap(find.byKey(const Key('languageTile')));
      await tester.pumpAndSettle();
      await tester.tap(find.text('English'));
      await tester.pumpAndSettle();

      expect(backend.user!.preferredLocale, 'en');
      expect(find.text('Language'), findsOneWidget);
      final direction = Directionality.of(
        tester.element(find.text('Language')),
      );
      expect(direction, TextDirection.ltr);
    });

    testWidgets('account: edit the name', (tester) async {
      backend.user = _ahmedEn;
      await start(tester, locale: const Locale('en'));
      await tester.tap(find.byIcon(Icons.person_outline));
      await tester.pumpAndSettle();

      await tester.tap(find.byKey(const Key('editNameTile')));
      await tester.pumpAndSettle();
      await tester.enterText(find.byKey(const Key('editNameField')), 'Ahmed Q');
      await tester.tap(find.byKey(const Key('saveNameDialogButton')));
      await tester.pumpAndSettle();

      expect(backend.user!.fullName, 'Ahmed Q');
      expect(find.text('Ahmed Q'), findsOneWidget);
    });

    testWidgets('logout asks first, then returns to login', (tester) async {
      backend.user = _ahmedEn;
      await start(tester, locale: const Locale('en'));
      await tester.tap(find.byIcon(Icons.person_outline));
      await tester.pumpAndSettle();

      await tester.tap(find.byKey(const Key('logoutTile')));
      await tester.pumpAndSettle();
      await tester.tap(find.text('Cancel'));
      await tester.pumpAndSettle();
      expect(backend.logoutCalls, 0);

      await tester.tap(find.byKey(const Key('logoutTile')));
      await tester.pumpAndSettle();
      await tester.tap(find.byKey(const Key('confirmLogoutButton')));
      await tester.pumpAndSettle();

      expect(backend.logoutCalls, 1);
      expect(find.byKey(const Key('phoneField')), findsOneWidget);
    });

    group('delete account (US-23)', () {
      Future<void> openDeleteScreen(WidgetTester tester) async {
        backend.user = _ahmedEn;
        await start(tester, locale: const Locale('en'));
        await tester.tap(find.byIcon(Icons.person_outline));
        await tester.pumpAndSettle();
        await tester.tap(find.byKey(const Key('deleteAccountTile')));
        await tester.pumpAndSettle();
      }

      Future<void> confirm(WidgetTester tester) async {
        await tester.tap(find.byKey(const Key('deleteAccountButton')));
        await tester.pumpAndSettle();
        await tester.tap(find.byKey(const Key('confirmDeleteAccountButton')));
        await tester.pumpAndSettle();
      }

      testWidgets('explains, asks, deletes, then a new login opens home', (
        tester,
      ) async {
        await openDeleteScreen(tester);
        expect(find.textContaining("can't be undone"), findsOneWidget);

        await tester.tap(find.byKey(const Key('deleteAccountButton')));
        await tester.pumpAndSettle();
        await tester.tap(find.text('Cancel'));
        await tester.pumpAndSettle();
        expect(backend.deleteCalls, 0);

        await confirm(tester);
        expect(backend.deleteCalls, 1);
        expect(backend.loggedIn, isFalse);
        expect(find.text('Your account was deleted.'), findsOneWidget);

        // The same number again: a new customer, and not the delete screen.
        await tester.enterText(
          find.byKey(const Key('phoneField')),
          '0551234567',
        );
        await tester.tap(find.byKey(const Key('sendCodeButton')));
        await tester.pumpAndSettle();
        await tester.enterText(find.byKey(const Key('otpField')), testCode);
        await tester.pumpAndSettle();
        await tester.enterText(find.byKey(const Key('fullNameField')), 'Sara');
        await tester.tap(find.byKey(const Key('saveNameButton')));
        await tester.pumpAndSettle();
        expect(find.byType(HomeScreen), findsOneWidget);
      });

      testWidgets('an open order: says why and keeps the user logged in', (
        tester,
      ) async {
        await openDeleteScreen(tester);
        backend.nextError = const ApiException(
          code: 'ACCOUNT_HAS_OPEN_ORDERS',
          status: 409,
        );
        await confirm(tester);

        expect(find.byKey(const Key('deleteAccountError')), findsOneWidget);
        expect(find.textContaining('You have an open order'), findsOneWidget);
        expect(backend.loggedIn, isTrue);
      });
    });
  });
}

/// Starts the app in a given language (the real default is Arabic).
class _FixedLocale extends LocaleNotifier {
  _FixedLocale(this.initial);
  final Locale initial;

  @override
  Locale build() => initial;
}
