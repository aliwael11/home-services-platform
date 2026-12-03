import 'package:material_ui/material_ui.dart';

/// Design tokens from docs/03-ui-design/README.md. Use these, never raw hex values in widgets.
abstract final class AppColors {
  static const primary = Color(0xFF0B7A63);
  static const primaryLight = Color(0xFF10957A);
  static const primarySoft = Color(0xFFE2F3EE);
  static const accent = Color(0xFFB9862A);
  static const background = Color(0xFFF6F8F7);
  static const surface = Color(0xFFFFFFFF);
  static const text = Color(0xFF13201B);
  static const muted = Color(0xFF5D6D67);
  static const border = Color(0xFFE1E7E4);
  static const error = Color(0xFFC62828);
}

abstract final class AppRadius {
  static const card = 16.0;
  static const field = 14.0;
  static const button = 14.0;
}
