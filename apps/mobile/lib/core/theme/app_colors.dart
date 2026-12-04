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

/// Order status colors (docs/03-ui-design/README.md): text on a soft background.
abstract final class StatusColors {
  static const newText = Color(0xFF1E4FB3);
  static const newBg = Color(0xFFEAF0FD);
  static const confirmedText = Color(0xFF6A3DC8);
  static const confirmedBg = Color(0xFFF1EBFC);
  static const onTheWayText = Color(0xFF8A5300);
  static const onTheWayBg = Color(0xFFFDF1D3);
  static const inProgressText = Color(0xFF8A6417);
  static const inProgressBg = Color(0xFFFBF3E4);
  static const completedText = AppColors.primary;
  static const completedBg = AppColors.primarySoft;
  static const cancelledText = Color(0xFFC2410C);
  static const cancelledBg = Color(0xFFFDECE4);
}

abstract final class AppRadius {
  static const card = 16.0;
  static const field = 14.0;
  static const button = 14.0;
}
