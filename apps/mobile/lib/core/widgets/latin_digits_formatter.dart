import 'package:flutter/services.dart';

/// Turns the digits of Arabic (٠-٩) and Persian (۰-۹) keyboards into 0-9.
/// Put it before any filter that only allows 0-9, or those keyboards type nothing.
class LatinDigitsFormatter extends TextInputFormatter {
  const LatinDigitsFormatter();

  static final _eastern = RegExp('[\u0660-\u0669\u06F0-\u06F9]');

  static String convert(String text) => text.replaceAllMapped(
    _eastern,
    // Both blocks start at a multiple of 16, so the low 4 bits are the digit.
    (m) => '${m[0]!.codeUnitAt(0) & 0xF}',
  );

  @override
  TextEditingValue formatEditUpdate(
    TextEditingValue oldValue,
    TextEditingValue newValue,
  ) => newValue.copyWith(text: convert(newValue.text)); // same length: the cursor stays valid
}
