import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:material_ui/material_ui.dart';

import 'core/providers.dart';
import 'core/router/app_router.dart';
import 'core/theme/app_theme.dart';
import 'features/notifications/application/push_coordinator.dart';
import 'l10n/gen/app_localizations.dart';

class AlTamayozApp extends ConsumerWidget {
  const AlTamayozApp({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    // US-20: device registration and notification taps live as long as the app.
    ref.watch(pushCoordinatorProvider);
    return MaterialApp.router(
      onGenerateTitle: (context) => AppLocalizations.of(context).appName,
      debugShowCheckedModeBanner: false,
      theme: buildAppTheme(),
      routerConfig: ref.watch(routerProvider),
      // Dark status bar by default; screens with a green header (home, account) switch
      // to light with their own AnnotatedRegion, which wins because it is deeper.
      builder: (context, child) => AnnotatedRegion<SystemUiOverlayStyle>(
        value: SystemUiOverlayStyle.dark,
        child: child!,
      ),
      locale: ref.watch(localeProvider),
      supportedLocales: AppLocalizations.supportedLocales,
      // material_ui's delegates (not flutter_localizations'), so Material widgets find them.
      localizationsDelegates: const [
        AppLocalizations.delegate,
        ...GlobalMaterialLocalizations.delegates,
      ],
    );
  }
}
