import 'package:flutter/gestures.dart';
import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';

import '../../core/theme/app_colors.dart';
import '../../l10n/gen/app_localizations.dart';

/// "By logging in, you agree to the Terms of Use and the Privacy Policy", with both names as links.
class LegalNotice extends StatefulWidget {
  const LegalNotice({super.key});

  @override
  State<LegalNotice> createState() => _LegalNoticeState();
}

class _LegalNoticeState extends State<LegalNotice> {
  // Pushed on top of login, so the typed phone number is still there on return.
  late final _terms = TapGestureRecognizer()
    ..onTap = () => context.push('/legal/terms');
  late final _privacy = TapGestureRecognizer()
    ..onTap = () => context.push('/legal/privacy');

  @override
  void dispose() {
    _terms.dispose();
    _privacy.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    const link = TextStyle(
      color: AppColors.primary,
      fontWeight: FontWeight.w600,
      decoration: TextDecoration.underline,
      decorationColor: AppColors.primary,
    );
    return Text.rich(
      key: const Key('legalNotice'),
      TextSpan(
        children: [
          TextSpan(text: l10n.termsNoticeStart),
          TextSpan(text: l10n.termsOfUse, style: link, recognizer: _terms),
          TextSpan(text: l10n.termsNoticeAnd),
          TextSpan(text: l10n.privacyPolicy, style: link, recognizer: _privacy),
        ],
      ),
      textAlign: TextAlign.center,
      style: Theme.of(context).textTheme.bodySmall
          ?.copyWith(color: AppColors.muted, height: 1.8),
    );
  }
}
