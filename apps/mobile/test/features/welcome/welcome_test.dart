import 'package:altamayoz_app/app.dart';
import 'package:altamayoz_app/core/providers.dart';
import 'package:altamayoz_app/features/auth/domain/app_user.dart';
import 'package:altamayoz_app/features/home/presentation/home_screen.dart';
import 'package:altamayoz_app/features/welcome/welcome_screen.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';

import '../../helpers/fakes.dart';

/// US-28: the slides shown once.
void main() {
  late FakeBackend backend;

  Future<void> start(
    WidgetTester tester, {
    Locale locale = const Locale('ar'),
    Size size = const Size(390, 844),
    double textScale = 1,
  }) async {
    tester.view.physicalSize = size * 3;
    tester.view.devicePixelRatio = 3;
    tester.platformDispatcher.textScaleFactorTestValue = textScale;
    addTearDown(tester.view.reset);
    addTearDown(tester.platformDispatcher.clearTextScaleFactorTestValue);
    await tester.pumpWidget(
      ProviderScope(
        key: UniqueKey(), // a second call is a new launch
        overrides: [
          ...fakeOverrides(backend),
          localeProvider.overrideWith(() => _Fixed(locale)),
        ],
        child: const AlTamayozApp(),
      ),
    );
    await tester.pumpAndSettle();
  }

  setUp(() => backend = FakeBackend()..welcome.seen = false);

  testWidgets('first launch: three slides, then "Browse" opens home', (
    tester,
  ) async {
    await start(tester);
    expect(find.text('بيتك نظيف وآمن'), findsOneWidget);

    // Right to left: the next slide comes from the left.
    await tester.fling(find.byType(PageView), const Offset(300, 0), 1000);
    await tester.pumpAndSettle();
    expect(find.text('احجز بسهولة'), findsOneWidget);
    await tester.fling(find.byType(PageView), const Offset(300, 0), 1000);
    await tester.pumpAndSettle();
    expect(find.text('تابع طلبك خطوة بخطوة'), findsOneWidget);
    expect(find.bySemanticsLabel('صفحة 3 من 3'), findsOneWidget);

    await tester.tap(find.byKey(const Key('welcomeBrowseButton')));
    await tester.pumpAndSettle();
    expect(find.byType(HomeScreen), findsOneWidget);

    await start(tester);
    expect(find.byType(WelcomeScreen), findsNothing);
    expect(find.byType(HomeScreen), findsOneWidget);
  });

  testWidgets('"Get started" opens login, and back goes to home', (
    tester,
  ) async {
    await start(tester, locale: const Locale('en'));
    await tester.tap(find.text('Get started'));
    await tester.pumpAndSettle();
    expect(find.byKey(const Key('phoneField')), findsOneWidget);
    expect(backend.welcome.seen, isTrue);

    await tester.tap(find.byType(BackButtonIcon));
    await tester.pumpAndSettle();
    expect(find.byType(HomeScreen), findsOneWidget);
  });

  testWidgets('a logged-in customer never sees them, also after logging out', (
    tester,
  ) async {
    backend
      ..user = const AppUser(
        id: 'u1',
        role: 'CUSTOMER',
        phone: '+966551234567',
        fullName: 'Sara',
        preferredLocale: 'ar',
      )
      ..loggedIn = true;
    await start(tester);
    expect(find.byType(HomeScreen), findsOneWidget);
    expect(backend.welcome.seen, isTrue);

    backend.loggedIn = false;
    await start(tester);
    expect(find.byType(WelcomeScreen), findsNothing);
  });

  testWidgets('storage that fails does not block the app', (tester) async {
    backend.welcome.broken = true;
    await start(tester);
    expect(find.byType(HomeScreen), findsOneWidget);
  });

  for (final (name, size, scale) in [
    ('a small phone', const Size(320, 568), 1.0),
    ('double-size text', const Size(390, 844), 2.0),
    ('a small phone with double-size text', const Size(320, 568), 2.0),
  ]) {
    for (final locale in const [Locale('ar'), Locale('en')]) {
      testWidgets('fits $name (${locale.languageCode})', (tester) async {
        await start(tester, locale: locale, size: size, textScale: scale);
        final next = Offset(locale.languageCode == 'ar' ? 250 : -250, 0);
        for (var i = 0; i < 2; i++) {
          await tester.fling(find.byType(PageView), next, 1000);
          await tester.pumpAndSettle();
        }
        await tester.tap(find.byKey(const Key('welcomeBrowseButton')));
        await tester.pumpAndSettle();
        expect(find.byType(WelcomeScreen), findsNothing);
      });
    }
  }
}

class _Fixed extends LocaleNotifier {
  _Fixed(this.locale);
  final Locale locale;

  @override
  Locale build() => locale;
}
