import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:material_ui/material_ui.dart';

import 'app.dart';

void main() {
  runApp(
    const ProviderScope(
      child: AlTamayozApp(applyFont: GoogleFonts.ibmPlexSansArabicTextTheme),
    ),
  );
}
