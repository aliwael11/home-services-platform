import 'package:altamayoz_app/app.dart';
import 'package:altamayoz_app/core/network/api_exception.dart';
import 'package:altamayoz_app/core/providers.dart';
import 'package:altamayoz_app/features/auth/domain/app_user.dart';
import 'package:altamayoz_app/features/catalog/presentation/service_details_screen.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';

import '../../helpers/fakes.dart';

void main() {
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

  Future<void> openTank(WidgetTester tester) async {
    await tester.tap(find.byKey(const Key('service-water-tank-cleaning')));
    await tester.pumpAndSettle();
  }

  setUp(() => backend = FakeBackend(newUserLocale: 'en'));

  group('M4 home (US-04)', () {
    testWidgets('shows every service with its price line', (tester) async {
      await start(tester);

      expect(find.text('Water tank cleaning'), findsOneWidget);
      expect(find.text('From SAR 200'), findsOneWidget);
      expect(find.text('SAR 200'), findsOneWidget); // one option: no "From"
      expect(find.text('Priced after inspection'), findsOneWidget);
    });

    testWidgets('category chips filter the list', (tester) async {
      await start(tester);
      await tester.tap(find.byKey(const Key('category-PEST_CONTROL')));
      await tester.pumpAndSettle();

      expect(find.text('Cockroach control'), findsOneWidget);
      expect(find.text('Water tank cleaning'), findsNothing);

      await tester.tap(find.byKey(const Key('category-ALL')));
      await tester.pumpAndSettle();
      expect(find.text('Water tank cleaning'), findsOneWidget);
    });

    testWidgets('search filters by name and says when nothing matches', (
      tester,
    ) async {
      await start(tester);
      await tester.enterText(find.byKey(const Key('searchField')), 'pigeon');
      await tester.pumpAndSettle();
      expect(find.text('Pigeon-repellent installation'), findsOneWidget);
      expect(find.text('Cockroach control'), findsNothing);

      await tester.enterText(find.byKey(const Key('searchField')), 'garden');
      await tester.pumpAndSettle();
      expect(find.text('No matching services'), findsOneWidget);
    });

    testWidgets('offline: shows an error with a working retry', (tester) async {
      backend.nextCatalogError = const ApiException(
        code: ApiException.networkError,
      );
      await start(tester);
      expect(
        find.text('No connection. Check your internet and try again.'),
        findsOneWidget,
      );

      await tester.tap(find.byKey(const Key('catalogRetryButton')));
      await tester.pumpAndSettle();
      expect(find.text('Water tank cleaning'), findsOneWidget);
    });
  });

  group('M5 service details (US-05)', () {
    testWidgets(
      'shows the description and options; the total follows the choice',
      (tester) async {
        await start(tester);
        await openTank(tester);

        expect(find.byType(ServiceDetailsScreen), findsOneWidget);
        expect(
          find.text('Draining, cleaning and sterilizing the tank'),
          findsOneWidget,
        );
        expect(find.text('Rooftop tank'), findsOneWidget);
        expect(find.text('SAR 350.50'), findsOneWidget);

        Text total() =>
            tester.widget<Text>(find.byKey(const Key('estimatedTotal')));
        expect(total().data, 'SAR 200'); // first option pre-selected

        await tester.tap(find.byKey(const Key('option-o-ground')));
        await tester.pumpAndSettle();
        expect(total().data, 'SAR 350.50');
      },
    );

    testWidgets('priced after inspection is shown as such in the total', (
      tester,
    ) async {
      await start(tester);
      final card = find.byKey(const Key('service-pigeon-control'));
      await tester.ensureVisible(card);
      await tester.pumpAndSettle();
      await tester.tap(card);
      await tester.pumpAndSettle();

      final total = tester.widget<Text>(
        find.byKey(const Key('estimatedTotal')),
      );
      expect(total.data, 'Priced after inspection');
    });

    testWidgets('a guest who taps Book now is asked to log in', (tester) async {
      await start(tester);
      await openTank(tester);
      await tester.tap(find.byKey(const Key('bookNowButton')));
      await tester.pumpAndSettle();

      expect(find.byKey(const Key('phoneField')), findsOneWidget);
    });

    testWidgets('a logged-in customer is told booking opens next update', (
      tester,
    ) async {
      backend
        ..user = const AppUser(
          id: 'u1',
          role: 'CUSTOMER',
          fullName: 'Sara',
          preferredLocale: 'en',
        )
        ..loggedIn = true;
      await start(tester);
      await openTank(tester);
      await tester.tap(find.byKey(const Key('bookNowButton')));
      await tester.pump();

      expect(find.text('Booking opens in the next update'), findsOneWidget);
    });

    testWidgets('a service removed meanwhile shows a message, not a crash', (
      tester,
    ) async {
      await start(tester);
      backend.services = [];
      await openTank(tester);

      expect(find.text('No matching services'), findsOneWidget);
      expect(find.byKey(const Key('bookNowButton')), findsNothing);
    });
  });
}

class _English extends LocaleNotifier {
  @override
  Locale build() => const Locale('en');
}
