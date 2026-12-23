import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';

import '../../../core/network/api_exception.dart';
import '../../../core/theme/app_colors.dart';
import '../../../l10n/gen/app_localizations.dart';
import '../application/catalog_providers.dart';
import '../domain/catalog.dart';
import 'catalog_widgets.dart';
import 'load_error.dart';

/// M5 · US-05: description, options with prices, and the estimated total.
class ServiceDetailsScreen extends ConsumerStatefulWidget {
  const ServiceDetailsScreen({super.key, required this.serviceId});

  final String serviceId;

  @override
  ConsumerState<ServiceDetailsScreen> createState() =>
      _ServiceDetailsScreenState();
}

class _ServiceDetailsScreenState extends ConsumerState<ServiceDetailsScreen> {
  String? _selectedId;

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final service = ref.watch(serviceProvider(widget.serviceId));

    return Scaffold(
      appBar: AppBar(title: Text(l10n.serviceDetailsTitle)),
      body: service.when(
        data: (s) => _details(context, s),
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (e, _) => Center(
          child: e is ApiException && e.status == 404
              // Hidden or removed while the customer was looking: back to the list.
              ? Text(l10n.noServicesFound)
              : LoadError(
                  error: e,
                  onRetry: () =>
                      ref.invalidate(serviceProvider(widget.serviceId)),
                ),
        ),
      ),
      bottomNavigationBar: service.value == null
          ? null
          : _BookingBar(
              serviceId: widget.serviceId,
              option: _selected(service.value!),
            ),
    );
  }

  /// The first option is pre-selected, as in the design.
  ServiceOption? _selected(CatalogService s) {
    if (s.options.isEmpty) return null;
    return s.options.firstWhere(
      (o) => o.id == _selectedId,
      orElse: () => s.options.first,
    );
  }

  Widget _details(BuildContext context, CatalogService s) {
    final l10n = AppLocalizations.of(context);
    final text = Theme.of(context).textTheme;
    final lang = Localizations.localeOf(context).languageCode;
    final selected = _selected(s);

    return ListView(
      padding: const EdgeInsets.all(20),
      children: [
        _Card(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  ServiceIcon(name: s.icon, size: 56),
                  const SizedBox(width: 14),
                  Expanded(
                    child: Text(
                      s.name.of(lang),
                      style: text.titleLarge?.copyWith(
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 14),
              Text(
                s.description.of(lang),
                style: text.bodyMedium?.copyWith(
                  color: AppColors.muted,
                  height: 1.6,
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: 24),
        Text(
          l10n.chooseOption,
          style: text.titleMedium?.copyWith(fontWeight: FontWeight.w700),
        ),
        const SizedBox(height: 12),
        RadioGroup<String>(
          groupValue: selected?.id,
          onChanged: (id) => setState(() => _selectedId = id),
          child: Column(
            children: [
              for (final o in s.options)
                Padding(
                  padding: const EdgeInsets.only(bottom: 10),
                  child: _OptionTile(
                    option: o,
                    selected: o.id == selected?.id,
                    onTap: () => setState(() => _selectedId = o.id),
                  ),
                ),
            ],
          ),
        ),
        const SizedBox(height: 8),
        _Card(
          child: Row(
            children: [
              const Icon(Icons.payments_outlined, color: AppColors.primary),
              const SizedBox(width: 12),
              Expanded(child: Text(l10n.payCashAfterService)),
            ],
          ),
        ),
      ],
    );
  }
}

class _OptionTile extends StatelessWidget {
  const _OptionTile({
    required this.option,
    required this.selected,
    required this.onTap,
  });

  final ServiceOption option;
  final bool selected;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final text = Theme.of(context).textTheme;
    final lang = Localizations.localeOf(context).languageCode;

    return Material(
      key: Key('option-${option.id}'),
      color: AppColors.surface,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(AppRadius.card),
        side: BorderSide(
          color: selected ? AppColors.primary : AppColors.border,
          width: selected ? 2 : 1,
        ),
      ),
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: onTap,
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 12),
          child: Row(
            children: [
              Radio<String>(value: option.id),
              Expanded(
                child: Text(
                  option.label.of(lang),
                  style: text.titleSmall?.copyWith(fontWeight: FontWeight.w600),
                ),
              ),
              const SizedBox(width: 8),
              Padding(
                padding: const EdgeInsetsDirectional.only(end: 8),
                child: Text(
                  priceLabel(l10n, option.price),
                  style: text.titleSmall?.copyWith(
                    color: option.price == null
                        ? AppColors.muted
                        : AppColors.primary,
                    fontWeight: FontWeight.w700,
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

/// Bottom bar: the estimated total of the selected option and "Book now".
class _BookingBar extends StatelessWidget {
  const _BookingBar({required this.serviceId, required this.option});

  final String serviceId;
  final ServiceOption? option;

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final text = Theme.of(context).textTheme;

    return Container(
      decoration: const BoxDecoration(
        color: AppColors.surface,
        border: Border(top: BorderSide(color: AppColors.border)),
      ),
      child: SafeArea(
        top: false,
        child: Padding(
          padding: const EdgeInsets.fromLTRB(20, 12, 20, 12),
          child: Row(
            children: [
              // Large text wraps instead of pushing the button off the screen.
              ConstrainedBox(
                constraints: BoxConstraints(
                  maxWidth: MediaQuery.sizeOf(context).width * 0.45,
                ),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      l10n.estimatedTotal,
                      style: text.bodySmall?.copyWith(color: AppColors.muted),
                    ),
                    Text(
                      priceLabel(l10n, option?.price),
                      key: const Key('estimatedTotal'),
                      style: text.titleMedium?.copyWith(
                        color: AppColors.primary,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(width: 16),
              Expanded(
                child: FilledButton(
                  key: const Key('bookNowButton'),
                  // Guests are sent to login by the router and brought back here.
                  onPressed: option == null
                      ? null
                      : () => context.push(
                          '/services/$serviceId/book?option=${option!.id}',
                        ),
                  child: Text(l10n.bookNow),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _Card extends StatelessWidget {
  const _Card({required this.child});

  final Widget child;

  @override
  Widget build(BuildContext context) => Container(
    padding: const EdgeInsets.all(16),
    decoration: BoxDecoration(
      color: AppColors.surface,
      borderRadius: BorderRadius.circular(AppRadius.card),
      border: Border.all(color: AppColors.border),
    ),
    child: child,
  );
}
