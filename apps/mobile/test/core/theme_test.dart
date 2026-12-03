import 'package:altamayoz_app/core/theme/app_theme.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  test('every text style uses the bundled brand font', () {
    final text = buildAppTheme().textTheme;
    for (final style in [
      text.displayLarge,
      text.headlineMedium,
      text.titleMedium,
      text.bodyLarge,
      text.labelLarge,
    ]) {
      expect(style?.fontFamily, brandFontFamily);
    }
  });
}
