import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:material_ui/material_ui.dart';

import '../../../core/theme/app_colors.dart';
import '../../../core/widgets/error_messages.dart';
import '../../../l10n/gen/app_localizations.dart';
import '../../auth/application/auth_controller.dart';

/// US-23: says what is deleted and what stays, then asks once more before deleting.
class DeleteAccountScreen extends ConsumerStatefulWidget {
  const DeleteAccountScreen({super.key});

  @override
  ConsumerState<DeleteAccountScreen> createState() =>
      _DeleteAccountScreenState();
}

class _DeleteAccountScreenState extends ConsumerState<DeleteAccountScreen> {
  bool _deleting = false;
  String? _error;

  Future<void> _delete() async {
    final l10n = AppLocalizations.of(context);
    final ok = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: Text(l10n.deleteAccountConfirmTitle),
        content: Text(l10n.deleteAccountConfirmBody),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context, false),
            child: Text(l10n.cancel),
          ),
          TextButton(
            key: const Key('confirmDeleteAccountButton'),
            onPressed: () => Navigator.pop(context, true),
            style: TextButton.styleFrom(foregroundColor: AppColors.error),
            child: Text(l10n.deleteAccountConfirm),
          ),
        ],
      ),
    );
    if (!(ok ?? false) || !mounted) return;

    // Taken now: the router leaves this screen as soon as the account is gone.
    final messenger = ScaffoldMessenger.of(context);
    setState(() {
      _deleting = true;
      _error = null;
    });
    try {
      await ref.read(authControllerProvider.notifier).deleteAccount();
      messenger.showSnackBar(SnackBar(content: Text(l10n.deleteAccountDone)));
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _deleting = false;
        _error = errorMessage(l10n, e);
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final text = Theme.of(context).textTheme;
    return Scaffold(
      appBar: AppBar(title: Text(l10n.deleteAccount)),
      body: ListView(
        padding: const EdgeInsets.all(20),
        children: [
          Text(
            l10n.deleteAccountIntro,
            style: text.titleMedium?.copyWith(fontWeight: FontWeight.w700),
          ),
          const SizedBox(height: 20),
          _Point(
            icon: Icons.delete_outline,
            color: AppColors.error,
            text: l10n.deleteAccountRemoved,
          ),
          _Point(
            icon: Icons.receipt_long_outlined,
            color: AppColors.primary,
            text: l10n.deleteAccountKept,
          ),
          _Point(
            icon: Icons.schedule,
            color: AppColors.primary,
            text: l10n.deleteAccountOpenOrders,
          ),
          const SizedBox(height: 12),
          if (_error != null) ...[
            Text(
              _error!,
              key: const Key('deleteAccountError'),
              style: const TextStyle(color: AppColors.error),
            ),
            const SizedBox(height: 12),
          ],
          FilledButton(
            key: const Key('deleteAccountButton'),
            style: FilledButton.styleFrom(backgroundColor: AppColors.error),
            onPressed: _deleting ? null : _delete,
            child: _deleting
                ? const SizedBox.square(
                    dimension: 22,
                    child: CircularProgressIndicator(strokeWidth: 2.5),
                  )
                : Text(l10n.deleteAccount),
          ),
        ],
      ),
    );
  }
}

class _Point extends StatelessWidget {
  const _Point({required this.icon, required this.color, required this.text});

  final IconData icon;
  final Color color;
  final String text;

  @override
  Widget build(BuildContext context) => Padding(
    padding: const EdgeInsets.only(bottom: 16),
    child: Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Icon(icon, color: color),
        const SizedBox(width: 12),
        Expanded(child: Text(text)),
      ],
    ),
  );
}
