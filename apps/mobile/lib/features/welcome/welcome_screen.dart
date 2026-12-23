import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';

import '../../core/theme/app_colors.dart';
import '../../core/widgets/brand_header.dart';
import '../../l10n/gen/app_localizations.dart';
import 'welcome_pictures.dart';
import 'welcome_seen.dart';

/// M1 · US-28: three slides the first time the app opens.
class WelcomeScreen extends ConsumerStatefulWidget {
  const WelcomeScreen({super.key});

  @override
  ConsumerState<WelcomeScreen> createState() => _WelcomeScreenState();
}

class _WelcomeScreenState extends ConsumerState<WelcomeScreen> {
  int _page = 0;

  void _leave(String location) {
    ref.read(welcomeSeenProvider.notifier).done();
    context.go(location);
  }

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final slides = [
      (const HomePicture(), l10n.welcomeTitle1, l10n.welcomeText1),
      (const BookingPicture(), l10n.welcomeTitle2, l10n.welcomeText2),
      (const TrackingPicture(), l10n.welcomeTitle3, l10n.welcomeText3),
    ];

    return Scaffold(
      body: SafeArea(
        child: Column(
          children: [
            const SizedBox(height: 12),
            const BrandHeader(),
            Expanded(
              child: PageView(
                onPageChanged: (page) => setState(() => _page = page),
                children: [
                  for (final (picture, title, text) in slides)
                    _Slide(picture: picture, title: title, text: text),
                ],
              ),
            ),
            const SizedBox(height: 12),
            _Dots(page: _page, total: slides.length),
            Padding(
              padding: const EdgeInsets.fromLTRB(20, 24, 20, 12),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  FilledButton(
                    key: const Key('welcomeStartButton'),
                    onPressed: () => _leave('/login'),
                    child: Text(l10n.welcomeStart),
                  ),
                  const SizedBox(height: 8),
                  TextButton(
                    key: const Key('welcomeBrowseButton'),
                    onPressed: () => _leave('/home'),
                    child: Text(
                      l10n.welcomeBrowse,
                      textAlign: TextAlign.center,
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _Slide extends StatelessWidget {
  const _Slide({
    required this.picture,
    required this.title,
    required this.text,
  });

  final Widget picture;
  final String title;
  final String text;

  @override
  Widget build(BuildContext context) {
    final style = Theme.of(context).textTheme;
    return LayoutBuilder(
      // Centered when there is room; scrolls on small phones and with large text.
      builder: (context, box) => SingleChildScrollView(
        padding: const EdgeInsets.symmetric(horizontal: 20),
        child: ConstrainedBox(
          constraints: BoxConstraints(minHeight: box.maxHeight),
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              ConstrainedBox(
                constraints: BoxConstraints(maxHeight: box.maxHeight * 0.6),
                child: AspectRatio(
                  aspectRatio: 4 / 3,
                  child: ExcludeSemantics(child: picture),
                ),
              ),
              const SizedBox(height: 28),
              Text(
                title,
                textAlign: TextAlign.center,
                style: style.headlineSmall?.copyWith(
                  fontWeight: FontWeight.w700,
                ),
              ),
              const SizedBox(height: 12),
              Text(
                text,
                textAlign: TextAlign.center,
                style: style.bodyLarge?.copyWith(color: AppColors.muted),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _Dots extends StatelessWidget {
  const _Dots({required this.page, required this.total});

  final int page;
  final int total;

  @override
  Widget build(BuildContext context) => Semantics(
    label: AppLocalizations.of(context).welcomePage(page + 1, total),
    child: Row(
      mainAxisAlignment: MainAxisAlignment.center,
      children: [
        for (var i = 0; i < total; i++)
          AnimatedContainer(
            duration: const Duration(milliseconds: 200),
            width: i == page ? 24 : 8,
            height: 8,
            margin: const EdgeInsets.symmetric(horizontal: 4),
            decoration: BoxDecoration(
              color: i == page
                  ? AppColors.primary
                  : AppColors.muted.withValues(alpha: 0.35),
              borderRadius: BorderRadius.circular(4),
            ),
          ),
      ],
    ),
  );
}
