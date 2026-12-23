import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

enum LegalPage { privacy, terms }

enum LegalBlockType { heading, bullet, paragraph }

typedef LegalBlock = ({LegalBlockType type, String text});

/// US-24: a legal text bundled with the app (`assets/legal`), so it opens offline.
/// The files are small Markdown: `updated: <date>`, then `## ` headings, `- ` bullets, paragraphs.
class LegalText {
  const LegalText({required this.updated, required this.blocks});

  factory LegalText.parse(String source) {
    final lines = source
        .split('\n')
        .map((l) => l.trim())
        .where((l) => l.isNotEmpty)
        .toList();
    const prefix = 'updated: ';
    if (lines.isEmpty || !lines.first.startsWith(prefix)) {
      throw const FormatException('A legal text starts with "updated: <date>"');
    }
    return LegalText(
      updated: DateTime.parse(lines.first.substring(prefix.length)),
      blocks: [
        for (final line in lines.skip(1))
          if (line.startsWith('## '))
            (type: LegalBlockType.heading, text: line.substring(3))
          else if (line.startsWith('- '))
            (type: LegalBlockType.bullet, text: line.substring(2))
          else
            (type: LegalBlockType.paragraph, text: line),
      ],
    );
  }

  final DateTime updated;
  final List<LegalBlock> blocks;
}

final legalTextProvider =
    FutureProvider.family<LegalText, ({LegalPage page, String language})>(
      (ref, key) async => LegalText.parse(
        await rootBundle.loadString(
          'assets/legal/${key.page.name}_${key.language}.md',
        ),
      ),
    );
