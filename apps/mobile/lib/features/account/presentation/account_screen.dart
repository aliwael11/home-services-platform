import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';

import '../../../core/theme/app_colors.dart';
import '../../../core/widgets/error_messages.dart';
import '../../../l10n/gen/app_localizations.dart';
import '../../auth/application/auth_controller.dart';
import '../../auth/domain/saudi_phone.dart';
import '../../auth/presentation/complete_profile_screen.dart';
import '../data/profile_repository.dart';

/// M12 · US-02/US-03/US-23: name, language, logout, delete account.
class AccountScreen extends ConsumerWidget {
  const AccountScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final l10n = AppLocalizations.of(context);
    final text = Theme.of(context).textTheme;
    final user = ref.watch(authControllerProvider).value;
    if (user == null) return const SizedBox.shrink();

    final initial = (user.fullName ?? '?').trim().characters.first;

    // Light status bar icons on the green header.
    return AnnotatedRegion<SystemUiOverlayStyle>(
      value: SystemUiOverlayStyle.light,
      child: Scaffold(
        body: ListView(
          padding: EdgeInsets.zero,
          children: [
            Container(
              color: AppColors.primary,
              padding: EdgeInsets.fromLTRB(
                20,
                MediaQuery.paddingOf(context).top + 24,
                20,
                28,
              ),
              child: Row(
                children: [
                  CircleAvatar(
                    radius: 30,
                    backgroundColor: Colors.white.withValues(alpha: 0.2),
                    child: Text(
                      initial,
                      style: text.headlineSmall?.copyWith(color: Colors.white),
                    ),
                  ),
                  const SizedBox(width: 16),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          user.fullName ?? '',
                          style: text.titleLarge?.copyWith(
                            color: Colors.white,
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                        if (user.phone != null)
                          Text(
                            SaudiPhone.formatInternational(user.phone!),
                            textDirection: TextDirection.ltr,
                            style: text.bodyMedium?.copyWith(
                              color: Colors.white70,
                            ),
                          ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 16),
            _Section(
              children: [
                ListTile(
                  key: const Key('editNameTile'),
                  leading: const Icon(
                    Icons.edit_outlined,
                    color: AppColors.primary,
                  ),
                  title: Text(l10n.accountEditName),
                  trailing: const Icon(Icons.chevron_right),
                  onTap: () => _editName(context, ref, user.fullName ?? ''),
                ),
                const Divider(height: 1),
                ListTile(
                  key: const Key('languageTile'),
                  leading: const Icon(Icons.language, color: AppColors.primary),
                  title: Text(l10n.accountLanguage),
                  subtitle: Text(
                    user.preferredLocale == 'ar'
                        ? l10n.languageArabic
                        : l10n.languageEnglish,
                  ),
                  trailing: const Icon(Icons.chevron_right),
                  onTap: () =>
                      _chooseLanguage(context, ref, user.preferredLocale),
                ),
              ],
            ),
            const SizedBox(height: 16),
            _Section(
              children: [
                ListTile(
                  key: const Key('privacyTile'),
                  leading: const Icon(
                    Icons.privacy_tip_outlined,
                    color: AppColors.primary,
                  ),
                  title: Text(l10n.privacyPolicy),
                  trailing: const Icon(Icons.chevron_right),
                  onTap: () => context.push('/legal/privacy'),
                ),
                const Divider(height: 1),
                ListTile(
                  key: const Key('termsTile'),
                  leading: const Icon(
                    Icons.description_outlined,
                    color: AppColors.primary,
                  ),
                  title: Text(l10n.termsOfUse),
                  trailing: const Icon(Icons.chevron_right),
                  onTap: () => context.push('/legal/terms'),
                ),
              ],
            ),
            const SizedBox(height: 16),
            _Section(
              children: [
                ListTile(
                  key: const Key('logoutTile'),
                  leading: const Icon(Icons.logout, color: AppColors.error),
                  title: Text(
                    l10n.logout,
                    style: const TextStyle(color: AppColors.error),
                  ),
                  onTap: () => _confirmLogout(context, ref),
                ),
                const Divider(height: 1),
                ListTile(
                  key: const Key('deleteAccountTile'),
                  leading: const Icon(
                    Icons.person_remove_outlined,
                    color: AppColors.error,
                  ),
                  title: Text(
                    l10n.deleteAccount,
                    style: const TextStyle(color: AppColors.error),
                  ),
                  trailing: const Icon(Icons.chevron_right),
                  onTap: () => context.go('/account/delete'),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }

  Future<void> _save(
    BuildContext context,
    WidgetRef ref, {
    String? fullName,
    String? preferredLocale,
  }) async {
    final l10n = AppLocalizations.of(context);
    final messenger = ScaffoldMessenger.of(context);
    try {
      final user = await ref
          .read(profileRepositoryProvider)
          .updateMe(fullName: fullName, preferredLocale: preferredLocale);
      ref.read(authControllerProvider.notifier).userUpdated(user);
    } catch (e) {
      messenger.showSnackBar(SnackBar(content: Text(errorMessage(l10n, e))));
    }
  }

  Future<void> _editName(
    BuildContext context,
    WidgetRef ref,
    String current,
  ) async {
    final name = await showDialog<String>(
      context: context,
      builder: (_) => _EditNameDialog(initial: current),
    );
    if (name != null && name != current && context.mounted) {
      await _save(context, ref, fullName: name);
    }
  }

  Future<void> _chooseLanguage(
    BuildContext context,
    WidgetRef ref,
    String current,
  ) async {
    final l10n = AppLocalizations.of(context);
    final picked = await showModalBottomSheet<String>(
      context: context,
      useRootNavigator: true, // above the bottom navigation bar
      showDragHandle: true,
      builder: (context) => SafeArea(
        child: RadioGroup<String>(
          groupValue: current,
          onChanged: (v) => Navigator.pop(context, v),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              RadioListTile(value: 'ar', title: Text(l10n.languageArabic)),
              RadioListTile(value: 'en', title: Text(l10n.languageEnglish)),
            ],
          ),
        ),
      ),
    );
    if (picked != null && picked != current && context.mounted) {
      await _save(context, ref, preferredLocale: picked);
    }
  }

  Future<void> _confirmLogout(BuildContext context, WidgetRef ref) async {
    final l10n = AppLocalizations.of(context);
    final ok = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: Text(l10n.logoutConfirmTitle),
        content: Text(l10n.logoutConfirmBody),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context, false),
            child: Text(l10n.cancel),
          ),
          TextButton(
            key: const Key('confirmLogoutButton'),
            onPressed: () => Navigator.pop(context, true),
            style: TextButton.styleFrom(foregroundColor: AppColors.error),
            child: Text(l10n.logout),
          ),
        ],
      ),
    );
    if (ok ?? false) await ref.read(authControllerProvider.notifier).logout();
  }
}

class _Section extends StatelessWidget {
  const _Section({required this.children});

  final List<Widget> children;

  @override
  Widget build(BuildContext context) => Card(
    margin: const EdgeInsets.symmetric(horizontal: 16),
    elevation: 0,
    color: AppColors.surface,
    shape: RoundedRectangleBorder(
      borderRadius: BorderRadius.circular(AppRadius.card),
      side: const BorderSide(color: AppColors.border),
    ),
    clipBehavior: Clip.antiAlias,
    child: Column(children: children),
  );
}

class _EditNameDialog extends StatefulWidget {
  const _EditNameDialog({required this.initial});

  final String initial;

  @override
  State<_EditNameDialog> createState() => _EditNameDialogState();
}

class _EditNameDialogState extends State<_EditNameDialog> {
  late final _name = TextEditingController(text: widget.initial);
  String? _error;

  @override
  void dispose() {
    _name.dispose();
    super.dispose();
  }

  void _submit() {
    if (validateFullName(_name.text) != null) {
      setState(() => _error = AppLocalizations.of(context).fullNameInvalid);
      return;
    }
    Navigator.pop(context, _name.text.trim());
  }

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    return AlertDialog(
      title: Text(l10n.accountEditName),
      content: TextField(
        key: const Key('editNameField'),
        controller: _name,
        autofocus: true,
        maxLength: 100,
        onSubmitted: (_) => _submit(),
        decoration: InputDecoration(
          labelText: l10n.fullNameLabel,
          errorText: _error,
          counterText: '',
        ),
      ),
      actions: [
        TextButton(
          onPressed: () => Navigator.pop(context),
          child: Text(l10n.cancel),
        ),
        TextButton(
          key: const Key('saveNameDialogButton'),
          onPressed: _submit,
          child: Text(l10n.save),
        ),
      ],
    );
  }
}
