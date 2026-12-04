import 'package:material_ui/material_ui.dart';

import '../../l10n/gen/app_localizations.dart';
import 'error_messages.dart';

/// Pull to refresh that says when it failed. The data already on screen stays, and a
/// snack bar gives the reason with "Try again" (test plan TP-70, Sprint 6): before,
/// a failed refresh kept the old data without a word.
Future<void> refreshWithFeedback(
  BuildContext context,
  Future<void> Function() refresh,
) async {
  final messenger = ScaffoldMessenger.of(context);
  final l10n = AppLocalizations.of(context);
  try {
    await refresh();
  } catch (e) {
    messenger
      ..hideCurrentSnackBar()
      ..showSnackBar(
        SnackBar(
          key: const Key('refreshFailedSnackBar'),
          content: Text(errorMessage(l10n, e)),
          action: SnackBarAction(
            label: l10n.retry,
            onPressed: () {
              if (context.mounted) refreshWithFeedback(context, refresh);
            },
          ),
        ),
      );
  }
}
