import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';

import '../../../core/theme/app_colors.dart';
import '../../../core/widgets/brand_header.dart';
import '../../../core/widgets/error_messages.dart';
import '../../../l10n/gen/app_localizations.dart';
import '../data/auth_repository.dart';
import '../domain/saudi_phone.dart';

/// M2 · US-01: enter the mobile number and request a code.
class LoginScreen extends ConsumerStatefulWidget {
  const LoginScreen({super.key});

  @override
  ConsumerState<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends ConsumerState<LoginScreen> {
  final _phone = TextEditingController();
  String? _error;
  bool _sending = false;

  @override
  void dispose() {
    _phone.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    final l10n = AppLocalizations.of(context);
    final phone = SaudiPhone.normalize(_phone.text);
    if (phone == null) {
      setState(() => _error = l10n.phoneInvalid);
      return;
    }
    setState(() {
      _error = null;
      _sending = true;
    });
    try {
      await ref.read(authRepositoryProvider).requestOtp(phone);
      if (mounted) await context.push('/otp', extra: phone);
    } catch (e) {
      if (mounted) setState(() => _error = errorMessage(l10n, e));
    } finally {
      if (mounted) setState(() => _sending = false);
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
              // Back to browsing: the catalog works without logging in.
              BrandHeader(onBack: () => context.go('/home')),
              const Spacer(),
              Text(
                l10n.loginTitle,
                style: text.headlineMedium?.copyWith(
                  fontWeight: FontWeight.w700,
                ),
              ),
              const SizedBox(height: 8),
              Text(
                l10n.loginSubtitle,
                style: text.bodyLarge?.copyWith(color: AppColors.muted),
              ),
              const SizedBox(height: 32),
              Text(l10n.phoneLabel, style: text.titleSmall),
              const SizedBox(height: 8),
              // Phone numbers read left-to-right even in Arabic.
              Directionality(
                textDirection: TextDirection.ltr,
                child: TextField(
                  key: const Key('phoneField'),
                  controller: _phone,
                  keyboardType: TextInputType.phone,
                  autofillHints: const [AutofillHints.telephoneNumberNational],
                  inputFormatters: [
                    FilteringTextInputFormatter.allow(RegExp(r'[0-9 ]')),
                    LengthLimitingTextInputFormatter(13),
                  ],
                  style: text.titleMedium,
                  onSubmitted: (_) => _submit(),
                  decoration: InputDecoration(
                    hintText: l10n.phoneHint,
                    // Red border only; the message is shown below, in the page's direction.
                    errorText: _error == null ? null : '',
                    errorStyle: const TextStyle(height: 0, fontSize: 0),
                    prefixIcon: Padding(
                      padding: const EdgeInsetsDirectional.only(
                        start: 16,
                        end: 12,
                      ),
                      child: Text(
                        '+966',
                        style: text.titleMedium?.copyWith(
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                    ),
                    prefixIconConstraints: const BoxConstraints(),
                  ),
                ),
              ),
              const SizedBox(height: 8),
              if (_error != null)
                Text(
                  _error!,
                  key: const Key('phoneError'),
                  style: text.bodySmall?.copyWith(color: AppColors.error),
                ),
              Text(
                l10n.phoneExample,
                style: text.bodySmall?.copyWith(color: AppColors.muted),
              ),
              const SizedBox(height: 24),
              FilledButton(
                key: const Key('sendCodeButton'),
                onPressed: _sending ? null : _submit,
                child: _sending
                    ? const SizedBox.square(
                        dimension: 22,
                        child: CircularProgressIndicator(
                          strokeWidth: 2.5,
                          color: Colors.white,
                        ),
                      )
                    : Text(l10n.sendCode),
              ),
              const Spacer(flex: 2),
              Text(
                l10n.termsNotice,
                textAlign: TextAlign.center,
                style: text.bodySmall?.copyWith(color: AppColors.muted),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
