import 'package:altamayoz_app/app.dart';
import 'package:altamayoz_app/core/providers.dart';
import 'package:altamayoz_app/core/storage/token_storage.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';

void main() {
  Widget app() => ProviderScope(
    overrides: [tokenStorageProvider.overrideWithValue(InMemoryTokenStorage())],
    child: const AlTamayozApp(),
  );

  testWidgets('starts in Arabic, right-to-left', (tester) async {
    await tester.pumpWidget(app());
    await tester.pumpAndSettle();

    expect(find.text('التميز'), findsOneWidget);
    final direction = Directionality.of(tester.element(find.text('التميز')));
    expect(direction, TextDirection.rtl);
  });

  testWidgets('switches to English, left-to-right', (tester) async {
    await tester.pumpWidget(app());
    await tester.pumpAndSettle();

    final container = ProviderScope.containerOf(
      tester.element(find.byType(Scaffold)),
    );
    container.read(localeProvider.notifier).set(const Locale('en'));
    await tester.pumpAndSettle();

    expect(find.text('AL TAMAYOZ'), findsOneWidget);
    final direction = Directionality.of(
      tester.element(find.text('AL TAMAYOZ')),
    );
    expect(direction, TextDirection.ltr);
  });
}
