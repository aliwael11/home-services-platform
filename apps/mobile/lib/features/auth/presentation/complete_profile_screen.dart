import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:material_ui/material_ui.dart';

import '../../../core/theme/app_colors.dart';
import '../../../core/widgets/brand_header.dart';
import '../../../core/widgets/error_messages.dart';
import '../../../l10n/gen/app_localizations.dart';
import '../../account/data/profile_repository.dart';
import '../application/auth_controller.dart';

/// US-02: a new customer enters their name once, right after the first login.
class CompleteProfileScreen extends ConsumerStatefulWidget {
  const CompleteProfileScreen({super.key});

  @override
  ConsumerState<CompleteProfileScreen> createState() =>
      _CompleteProfileScreenState();
}

/// Same rule as the API (`UpdateMeDto`): 2–100 characters after trimming.
String? validateFullName(String value) {
  final name = value.trim();
  return name.length < 2 || name.length > 100 ? 'invalid' : null;
}

class _CompleteProfileScreenState extends ConsumerState<CompleteProfileScreen> {
  final _name = TextEditingController();
  String? _error;
  bool _saving = false;

  @override
  void dispose() {
    _name.dispose();
    super.dispose();
  }

  Future<void> _save() async {
    final l10n = AppLocalizations.of(context);
    if (validateFullName(_name.text) != null) {
      setState(() => _error = l10n.fullNameInvalid);
      return;
    }
    setState(() {
      _error = null;
      _saving = true;
    });
    try {
      final user = await ref
          .read(profileRepositoryProvider)
          .updateMe(fullName: _name.text.trim());
      ref.read(authControllerProvider.notifier).userUpdated(user);
    } catch (e) {
      if (mounted) setState(() => _error = errorMessage(l10n, e));
    } finally {
      if (mounted) setState(() => _saving = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final text = Theme.of(context).textTheme;

    return Scaffold(
      body: SafeArea(
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 12),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              const BrandHeader(),
              const Spacer(),
              Text(
                l10n.completeProfileTitle,
                style: text.headlineMedium?.copyWith(
                  fontWeight: FontWeight.w700,
                ),
              ),
              const SizedBox(height: 8),
              Text(
                l10n.completeProfileSubtitle,
                style: text.bodyLarge?.copyWith(color: AppColors.muted),
              ),
              const SizedBox(height: 32),
              TextField(
                key: const Key('fullNameField'),
                controller: _name,
                autofocus: true,
                textCapitalization: TextCapitalization.words,
                autofillHints: const [AutofillHints.name],
                maxLength: 100,
                onSubmitted: (_) => _save(),
                decoration: InputDecoration(
                  labelText: l10n.fullNameLabel,
                  errorText: _error,
                  counterText: '',
                ),
              ),
              const SizedBox(height: 24),
              FilledButton(
                key: const Key('saveNameButton'),
                onPressed: _saving ? null : _save,
                child: _saving
                    ? const SizedBox.square(
                        dimension: 22,
                        child: CircularProgressIndicator(
                          strokeWidth: 2.5,
                          color: Colors.white,
                        ),
                      )
                    : Text(l10n.continueAction),
              ),
              const Spacer(flex: 2),
            ],
          ),
        ),
      ),
    );
  }
}
