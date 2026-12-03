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
    await tester.enterText(find.byKey(const Key('phoneField')), '0551234567');
    await tester.tap(find.byKey(const Key('sendCodeButton')));
    await tester.pumpAndSettle();
    await tester.enterText(find.byKey(const Key('otpField')), code);
    await tester.pumpAndSettle();
  }

  setUp(() => backend = FakeBackend(newUserLocale: 'en'));

  group('logged out', () {
    testWidgets('starts on the login screen, in Arabic and right-to-left', (
      tester,
    ) async {
      await start(tester);

      expect(find.text('تسجيل الدخول'), findsOneWidget);
      final direction = Directionality.of(
        tester.element(find.text('تسجيل الدخول')),
      );
      expect(direction, TextDirection.rtl);
    });

    testWidgets('rejects an invalid number without calling the API', (
      tester,
    ) async {
      await start(tester, locale: const Locale('en'));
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
      expect(find.text('Log in'), findsOneWidget);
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
