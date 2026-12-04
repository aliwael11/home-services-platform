import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';

import '../../../core/theme/app_colors.dart';
import '../../../core/widgets/refresh_feedback.dart';
import '../../../l10n/gen/app_localizations.dart';
import '../../auth/application/auth_controller.dart';
import '../../catalog/application/catalog_providers.dart';
import '../../catalog/domain/catalog.dart';
import '../../catalog/presentation/catalog_widgets.dart';
import '../../catalog/presentation/load_error.dart';
import '../../catalog/presentation/service_card.dart';

/// M4 · US-04: categories, search and service cards. Works without logging in.
class HomeScreen extends ConsumerStatefulWidget {
  const HomeScreen({super.key});

  @override
  ConsumerState<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends ConsumerState<HomeScreen> {
  ServiceCategory? _category;
  String _query = '';

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final services = ref.watch(servicesProvider);

    return AnnotatedRegion<SystemUiOverlayStyle>(
      value: SystemUiOverlayStyle.light,
      child: Scaffold(
        body: RefreshIndicator(
          onRefresh: () => refreshWithFeedback(
            context,
            () => ref.refresh(servicesProvider.future),
          ),
          child: CustomScrollView(
            slivers: [
              SliverToBoxAdapter(
                child: _Header(onSearch: (q) => setState(() => _query = q)),
              ),
              SliverToBoxAdapter(child: _categoryChips(l10n)),
              ...services.when(
                data: (all) => _grid(
                  l10n,
                  filterServices(all, category: _category, query: _query),
                ),
                loading: () => const [
                  SliverFillRemaining(
                    hasScrollBody: false,
                    child: Center(child: CircularProgressIndicator()),
                  ),
                ],
                error: (e, _) => [
                  SliverFillRemaining(
                    hasScrollBody: false,
                    child: Center(
                      child: LoadError(
                        error: e,
                        onRetry: () => ref.invalidate(servicesProvider),
                      ),
                    ),
                  ),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _categoryChips(AppLocalizations l10n) => SizedBox(
    height: 64,
    child: ListView(
      scrollDirection: Axis.horizontal,
      padding: const EdgeInsets.fromLTRB(20, 12, 20, 8),
      children: [
        for (final c in <ServiceCategory?>[null, ...ServiceCategory.values])
          Padding(
            padding: const EdgeInsetsDirectional.only(end: 8),
            child: ChoiceChip(
              key: Key('category-${c?.apiValue ?? 'ALL'}'),
              label: Text(categoryLabel(l10n, c)),
              selected: _category == c,
              showCheckmark: false,
              selectedColor: AppColors.primary,
              backgroundColor: AppColors.surface,
              labelStyle: TextStyle(
                color: _category == c ? Colors.white : AppColors.text,
                fontWeight: FontWeight.w600,
              ),
              side: BorderSide(
                color: _category == c ? AppColors.primary : AppColors.border,
              ),
              shape: const StadiumBorder(),
              onSelected: (_) => setState(() => _category = c),
            ),
          ),
      ],
    ),
  );

  List<Widget> _grid(AppLocalizations l10n, List<CatalogService> list) {
    if (list.isEmpty) {
      return [
        SliverFillRemaining(
          hasScrollBody: false,
          child: Center(
            child: Text(
              l10n.noServicesFound,
              style: const TextStyle(color: AppColors.muted),
            ),
          ),
        ),
      ];
    }
    // 80 for the padding and icon, the rest grows with the text size, so the card
    // still fits its name and price with Larger Text (test plan TP-64, Sprint 6).
    final cardHeight = 80 + MediaQuery.textScalerOf(context).scale(88);
    return [
      SliverPadding(
        padding: const EdgeInsets.fromLTRB(20, 8, 20, 24),
        sliver: SliverGrid.builder(
          itemCount: list.length,
          gridDelegate: SliverGridDelegateWithFixedCrossAxisCount(
            crossAxisCount: 2,
            mainAxisSpacing: 12,
            crossAxisSpacing: 12,
            mainAxisExtent: cardHeight,
          ),
          itemBuilder: (context, i) => ServiceCard(
            key: Key('service-${list[i].slug}'),
            service: list[i],
            onTap: () => context.push('/services/${list[i].id}'),
          ),
        ),
      ),
    ];
  }
}

/// Green header: brand, greeting (or a login button for guests) and the search box.
class _Header extends ConsumerWidget {
  const _Header({required this.onSearch});

  final ValueChanged<String> onSearch;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final l10n = AppLocalizations.of(context);
    final text = Theme.of(context).textTheme;
    final user = ref.watch(authControllerProvider).value;
    final firstName = user?.fullName?.split(' ').first;

    return Stack(
      children: [
        Container(
          height: 190 + MediaQuery.paddingOf(context).top,
          decoration: const BoxDecoration(
            gradient: LinearGradient(
              colors: [AppColors.primaryLight, AppColors.primary],
              begin: AlignmentDirectional.topStart,
              end: AlignmentDirectional.bottomEnd,
            ),
            borderRadius: BorderRadius.vertical(bottom: Radius.circular(28)),
          ),
        ),
        SafeArea(
          bottom: false,
          child: Padding(
            padding: const EdgeInsets.fromLTRB(20, 12, 20, 0),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Row(
                  children: [
                    const Icon(
                      Icons.verified_user_outlined,
                      color: Colors.white,
                      size: 22,
                    ),
                    const SizedBox(width: 8),
                    Text(
                      'AL TAMAYOZ',
                      style: text.titleSmall?.copyWith(
                        color: Colors.white,
                        fontWeight: FontWeight.w700,
                        letterSpacing: 0.5,
                      ),
                    ),
                    const Spacer(),
                    if (user == null)
                      FilledButton.tonal(
                        key: const Key('homeLoginButton'),
                        onPressed: () => context.go('/login'),
                        style: FilledButton.styleFrom(
                          backgroundColor: Colors.white,
                          foregroundColor: AppColors.primary,
                          minimumSize: const Size(0, 36),
                          padding: const EdgeInsets.symmetric(horizontal: 16),
                        ),
                        child: Text(l10n.loginTitle),
                      ),
                  ],
                ),
                const SizedBox(height: 20),
                Text(
                  firstName == null || firstName.isEmpty
                      ? l10n.homeWelcome
                      : l10n.homeGreeting(firstName),
                  style: text.headlineSmall?.copyWith(
                    color: Colors.white,
                    fontWeight: FontWeight.w700,
                  ),
                ),
                const SizedBox(height: 4),
                Text(
                  l10n.homeSubtitle,
                  style: text.bodyMedium?.copyWith(color: Colors.white70),
                ),
                const SizedBox(height: 20),
                Material(
                  elevation: 2,
                  shadowColor: Colors.black26,
                  borderRadius: BorderRadius.circular(AppRadius.field),
                  child: TextField(
                    key: const Key('searchField'),
                    onChanged: onSearch,
                    textInputAction: TextInputAction.search,
                    decoration: InputDecoration(
                      hintText: l10n.searchHint,
                      prefixIcon: const Icon(Icons.search),
                      filled: true,
                      fillColor: AppColors.surface,
                      border: OutlineInputBorder(
                        borderRadius: BorderRadius.circular(AppRadius.field),
                        borderSide: BorderSide.none,
                      ),
                    ),
                  ),
                ),
              ],
            ),
          ),
        ),
      ],
    );
  }
}
