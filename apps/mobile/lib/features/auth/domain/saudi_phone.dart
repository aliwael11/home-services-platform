/// Saudi mobile number rules for the login form. Pure Dart: no Flutter, easy to test.
abstract final class SaudiPhone {
  /// What the user typed after the fixed "+966" prefix, e.g. "55 123 4567" or "0551234567".
  /// Returns the local form the API accepts ("0551234567"), or null if invalid.
  static String? normalize(String input) {
    var digits = input.replaceAll(RegExp(r'[\s-]'), '');
    if (digits.startsWith('+966')) digits = digits.substring(4);
    if (digits.startsWith('966')) digits = digits.substring(3);
    if (digits.startsWith('0')) digits = digits.substring(1);
    if (!RegExp(r'^5\d{8}$').hasMatch(digits)) return null;
    return '0$digits';
  }

  /// "0551234567" -> "05XXXXX567", as on the OTP screen design (M3).
  static String mask(String local) => local.length < 6
      ? local
      : '${local.substring(0, 2)}${'X' * (local.length - 5)}${local.substring(local.length - 3)}';

  /// "+966551234567" -> "+966 55 123 4567" for display.
  static String formatInternational(String e164) {
    final m = RegExp(r'^\+966(\d{2})(\d{3})(\d{4})$').firstMatch(e164);
    return m == null ? e164 : '+966 ${m[1]} ${m[2]} ${m[3]}';
  }
}
