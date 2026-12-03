import 'package:altamayoz_app/features/auth/domain/saudi_phone.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  group('SaudiPhone.normalize', () {
    test('accepts the common ways people type a mobile number', () {
      for (final input in [
        '0551234567',
        '551234567',
        '55 123 4567',
        '055-123-4567',
        '+966551234567',
        '966551234567',
      ]) {
        expect(SaudiPhone.normalize(input), '0551234567', reason: input);
      }
    });

    test('rejects landlines, short and long numbers', () {
      for (final input in [
        '',
        '0112345678',
        '05512345',
        '05512345678',
        'abc',
      ]) {
        expect(SaudiPhone.normalize(input), isNull, reason: input);
      }
    });
  });

  test('mask hides the middle digits', () {
    expect(SaudiPhone.mask('0551234567'), '05XXXXX567');
  });

  test('formatInternational groups the digits', () {
    expect(SaudiPhone.formatInternational('+966551234567'), '+966 55 123 4567');
    expect(SaudiPhone.formatInternational('weird'), 'weird');
  });
}
