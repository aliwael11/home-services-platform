import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';

import '../../../core/theme/app_colors.dart';
import '../../../core/widgets/refresh_feedback.dart';
import '../../../l10n/gen/app_localizations.dart';
import '../../catalog/presentation/catalog_widgets.dart';
import '../../catalog/presentation/load_error.dart';
import '../application/orders_providers.dart';
import '../domain/order.dart';
import 'orders_widgets.dart';

/// M9 · US-09: my orders, newest first, split into Current and Past.
class MyOrdersScreen extends ConsumerStatefulWidget {
  const MyOrdersScreen({super.key});

  @override
  ConsumerState<MyOrdersScreen> createState() => _MyOrdersScreenState();
}

class _MyOrdersScreenState extends ConsumerState<MyOrdersScreen> {
  bool _past = false;

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final orders = ref.watch(myOrdersProvider);
    final controller = ref.read(myOrdersProvider.notifier);

    return Scaffold(
      appBar: AppBar(
        title: Text(l10n.navOrders),
        bottom: PreferredSize(
          preferredSize: const Size.fromHeight(60),
          child: Padding(
            padding: const EdgeInsets.fromLTRB(20, 0, 20, 12),
            child: SizedBox(
              width: double.infinity,
              child: SegmentedButton<bool>(
                showSelectedIcon: false,
                segments: [
                  ButtonSegment(
                    value: false,
                    label: Text(
                      l10n.ordersTabCurrent,
                      key: const Key('ordersTabCurrent'),
                    ),
                  ),
                  ButtonSegment(
                    value: true,
                    label: Text(
                      l10n.ordersTabPast,
                      key: const Key('ordersTabPast'),
                    ),
                  ),
                ],
                selected: {_past},
                onSelectionChanged: (s) => setState(() => _past = s.first),
              ),
            ),
          ),
        ),
      ),
      body: switch (orders) {
        AsyncValue(:final value?) => RefreshIndicator(
          onRefresh: () => refreshWithFeedback(context, controller.refresh),
          child: _OrderList(
            orders: _past ? value.past : value.current,
            empty: _past ? l10n.ordersEmptyPast : l10n.ordersEmptyCurrent,
            hasMore: value.hasMore,
            onLoadMore: controller.loadMore,
          ),
        ),
        AsyncValue(:final error?) => Center(
          child: LoadError(
            error: error,
            onRetry: () => ref.invalidate(myOrdersProvider),
            retryKey: const Key('ordersRetryButton'),
          ),
        ),
        _ => const Center(child: CircularProgressIndicator()),
      },
    );
  }
}

class _OrderList extends StatelessWidget {
  const _OrderList({
    required this.orders,
    required this.empty,
    required this.hasMore,
    required this.onLoadMore,
  });

  final List<Order> orders;
  final String empty;
  final bool hasMore;
  final Future<void> Function() onLoadMore;

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    // Always scrollable, so pull to refresh also works on an empty list.
    return ListView(
      physics: const AlwaysScrollableScrollPhysics(),
      padding: const EdgeInsets.all(20),
      children: [
        if (orders.isEmpty)
          Padding(
            padding: const EdgeInsets.only(top: 80),
            child: Column(
              children: [
                const Icon(
                  Icons.receipt_long_outlined,
                  size: 48,
                  color: AppColors.muted,
                ),
                const SizedBox(height: 12),
                Text(empty, style: const TextStyle(color: AppColors.muted)),
              ],
            ),
          ),
        for (final order in orders) ...[
          _OrderCard(order: order),
          const SizedBox(height: 12),
        ],
        // Current and Past are split on the client, so older pages may hold more of either.
        if (hasMore)
          Center(
            child: TextButton(
              key: const Key('ordersLoadMore'),
              onPressed: onLoadMore,
              child: Text(l10n.ordersLoadMore),
            ),
          ),
      ],
    );
  }
}

class _OrderCard extends StatelessWidget {
  const _OrderCard({required this.order});

  final Order order;

  @override
  Widget build(BuildContext context) {
    final text = Theme.of(context).textTheme;
    final lang = Localizations.localeOf(context).languageCode;
    return Material(
      color: AppColors.surface,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(AppRadius.card),
        side: const BorderSide(color: AppColors.border),
      ),
      child: InkWell(
        key: Key('order-${order.orderNumber}'),
        borderRadius: BorderRadius.circular(AppRadius.card),
        onTap: () => context.go('/orders/${order.id}'),
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  ServiceIcon(name: order.icon, size: 44),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          order.serviceName.of(lang),
                          style: text.titleSmall?.copyWith(
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                        const SizedBox(height: 2),
                        Text(
                          order.orderNumber,
                          style: text.bodySmall?.copyWith(
                            color: AppColors.muted,
                          ),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(width: 8),
                  StatusChip(status: order.status),
                ],
              ),
              const SizedBox(height: 14),
              Row(
                children: [
                  const Icon(Icons.schedule, size: 16, color: AppColors.muted),
                  const SizedBox(width: 4),
                  Expanded(
                    child: Text(
                      orderTimeLabel(context, order),
                      style: text.bodySmall?.copyWith(color: AppColors.muted),
                    ),
                  ),
                  const Icon(
                    Icons.location_on_outlined,
                    size: 16,
                    color: AppColors.muted,
                  ),
                  const SizedBox(width: 4),
                  Text(
                    order.cityName.of(lang),
                    style: text.bodySmall?.copyWith(color: AppColors.muted),
                  ),
                ],
              ),
              if (order.status != OrderStatus.cancelled) ...[
                const SizedBox(height: 14),
                _ProgressBar(status: order.status),
              ],
            ],
          ),
        ),
      ),
    );
  }
}

/// Five segments, one per step of the happy path; filled up to the current one.
class _ProgressBar extends StatelessWidget {
  const _ProgressBar({required this.status});

  final OrderStatus status;

  @override
  Widget build(BuildContext context) {
    final reached = trackerSteps.indexOf(status);
    return Row(
      children: [
        for (var i = 0; i < trackerSteps.length; i++) ...[
          if (i > 0) const SizedBox(width: 6),
          Expanded(
            child: Container(
              height: 6,
              decoration: BoxDecoration(
                color: i <= reached ? AppColors.primary : AppColors.border,
                borderRadius: BorderRadius.circular(3),
              ),
            ),
          ),
        ],
      ],
    );
  }
}
