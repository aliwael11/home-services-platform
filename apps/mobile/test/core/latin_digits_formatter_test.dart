import 'package:altamayoz_app/core/widgets/latin_digits_formatter.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  test('converts Arabic and Persian digits and leaves the rest', () {
    expect(LatinDigitsFormatter.convert('٠١٢٣٤٥٦٧٨٩'), '0123456789');
    expect(LatinDigitsFormatter.convert('۰۱۲۳۴۵۶۷۸۹'), '0123456789');
    expect(LatinDigitsFormatter.convert('055 حي 12'), '055 حي 12');
  });
}
