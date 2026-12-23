import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:intl/intl.dart';
import 'package:material_ui/material_ui.dart';

import '../../core/theme/app_colors.dart';
import '../../l10n/gen/app_localizations.dart';
import 'legal_text.dart';

/// US-24: the privacy policy or the terms, in the app's language.
class LegalScreen extends ConsumerWidget {
  const LegalScreen({super.key, required this.page});

  final LegalPage page;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final l10n = AppLocalizations.of(context);
    final theme = Theme.of(context).textTheme;
    final language = Localizations.localeOf(context).languageCode;
    final text = ref.watch(legalTextProvider((page: page, language: language)));
    return Scaffold(
      appBar: AppBar(
        title: Text(switch (page) {
          LegalPage.privacy => l10n.privacyPolicy,
          LegalPage.terms => l10n.termsOfUse,
        }),
      ),
      body: switch (text) {
        AsyncData(:final value) => SingleChildScrollView(
          padding: const EdgeInsets.fromLTRB(20, 8, 20, 32),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Text(
                l10n.legalUpdated(_date(value.updated, language)),
                style: theme.bodySmall?.copyWith(color: AppColors.muted),
              ),
              // Until a lawyer approves the text (going-live checklist).
              Text(
                l10n.legalDraft,
                style: theme.bodySmall?.copyWith(color: AppColors.muted),
              ),
              const SizedBox(height: 16),
              for (final block in value.blocks) _Block(block),
            ],
          ),
        ),
        AsyncError() => Center(child: Text(l10n.errorUnknown)),
        _ => const Center(child: CircularProgressIndicator()),
      },
    );
  }

  /// Latin digits in both languages, like the rest of the app.
  static String _date(DateTime d, String language) =>
      '${d.day} ${DateFormat('MMMM', language).format(d)} ${d.year}';
}

class _Block extends StatelessWidget {
  const _Block(this.block);

  final LegalBlock block;

  @override
  Widget build(BuildContext context) {
    final text = Theme.of(context).textTheme;
    return switch (block.type) {
      LegalBlockType.heading => Padding(
        padding: const EdgeInsets.only(top: 16, bottom: 8),
        child: Semantics(
          header: true,
          child: Text(
            block.text,
            style: text.titleMedium?.copyWith(fontWeight: FontWeight.w700),
          ),
        ),
      ),
      LegalBlockType.bullet => Padding(
        padding: const EdgeInsets.only(bottom: 8),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const ExcludeSemantics(child: Text('•')),
            const SizedBox(width: 10),
            Expanded(child: Text(block.text)),
          ],
        ),
      ),
      LegalBlockType.paragraph => Padding(
        padding: const EdgeInsets.only(bottom: 8),
        child: Text(block.text),
      ),
    };
  }
}
