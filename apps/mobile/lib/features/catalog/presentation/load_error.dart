import 'package:material_ui/material_ui.dart';

import '../../../core/theme/app_colors.dart';
import '../../../core/widgets/error_messages.dart';
import '../../../l10n/gen/app_localizations.dart';

/// Shown when data could not be loaded (e.g. offline), with a retry button.
class LoadError extends StatelessWidget {
  const LoadError({
    super.key,
    required this.error,
    required this.onRetry,
    this.retryKey = const Key('catalogRetryButton'),
    this.message,
  });

  final Object error;
  final VoidCallback onRetry;
  final Key retryKey;

  /// Overrides the message chosen from the error's code.
  final String? message;

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    return Padding(
      padding: const EdgeInsets.all(32),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          const Icon(Icons.wifi_off_rounded, size: 40, color: AppColors.muted),
          const SizedBox(height: 12),
          Text(
            message ?? errorMessage(l10n, error),
            textAlign: TextAlign.center,
            style: Theme.of(context).textTheme.bodyLarge
                ?.copyWith(color: AppColors.muted),
          ),
          const SizedBox(height: 16),
          OutlinedButton(
            key: retryKey,
            onPressed: onRetry,
            child: Text(l10n.retry),
          ),
        ],
      ),
    );
  }
}
