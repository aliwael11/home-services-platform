import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';

import '../../../core/network/api_exception.dart';
import '../../../core/theme/app_colors.dart';
import '../../../core/widgets/error_messages.dart';
import '../../../core/widgets/refresh_feedback.dart';
import '../../../l10n/gen/app_localizations.dart';
import '../../booking/presentation/booking_widgets.dart';
import '../../catalog/presentation/catalog_widgets.dart';
import '../../catalog/presentation/load_error.dart';
import '../application/orders_providers.dart';
import '../domain/order.dart';
import 'orders_widgets.dart';
import 'team_card.dart';

/// M10 · US-10 / US-11 / US-21: an order's progress and details, cancel while it is
/// new, and rate it (M11) once it is completed.
class OrderTrackingScreen extends ConsumerStatefulWidget {
  const OrderTrackingScreen({super.key, required this.orderId});

  final String orderId;

  @override
  ConsumerState<OrderTrackingScreen> createState() =>
      _OrderTrackingScreenState();
}

class _OrderTrackingScreenState extends ConsumerState<OrderTrackingScreen> {
  bool _cancelling = false;
  bool _rating = false;

  void _back() => context.canPop() ? context.pop() : context.go('/orders');

  Future<void> _cancel() async {
    final reason = await showDialog<String>(
      context: context,
      builder: (_) => const _CancelDialog(),
    );
    if (reason == null || !mounted) return;

    final l10n = AppLocalizations.of(context);
    final messenger = ScaffoldMessenger.of(context);
    setState(() => _cancelling = true);
    try {
      await ref
          .read(myOrdersProvider.notifier)
          .cancel(widget.orderId, reason: reason);
      messenger.showSnackBar(SnackBar(content: Text(l10n.orderCancelled)));
    } on ApiException catch (e) {
      messenger.showSnackBar(SnackBar(content: Text(errorMessage(l10n, e))));
      // The order probably moved on meanwhile: show what it is now.
      ref
        ..invalidate(orderDetailProvider(widget.orderId))
        ..invalidate(myOrdersProvider);
    } finally {
      if (mounted) setState(() => _cancelling = false);
    }
  }

  Future<void> _rate(Order order) async {
    final input = await showModalBottomSheet<_RatingInput>(
      context: context,
      isScrollControlled: true,
      showDragHandle: true,
      // Above the tab bar, like the M11 design.
      useRootNavigator: true,
      builder: (_) => _RateSheet(order: order),
    );
    if (input == null || !mounted) return;

    final l10n = AppLocalizations.of(context);
    final messenger = ScaffoldMessenger.of(context);
    setState(() => _rating = true);
    try {
      await ref
          .read(myOrdersProvider.notifier)
          .rate(widget.orderId, stars: input.stars, comment: input.comment);
      messenger.showSnackBar(SnackBar(content: Text(l10n.rateThanks)));
    } on ApiException catch (e) {
      messenger.showSnackBar(SnackBar(content: Text(errorMessage(l10n, e))));
      // Already rated (another device) or no longer rateable: show what it is now.
      if (e.code != ApiException.networkError) {
        ref.invalidate(orderDetailProvider(widget.orderId));
      }
    } finally {
      if (mounted) setState(() => _rating = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final order = ref.watch(orderDetailProvider(widget.orderId));
    final loaded = order.value;

    return Scaffold(
      appBar: AppBar(
        leading: IconButton(
          key: const Key('trackingBackButton'),
          icon: const BackButtonIcon(),
          tooltip: MaterialLocalizations.of(context).backButtonTooltip,
          onPressed: _back,
        ),
        centerTitle: true,
        title: loaded == null
            ? null
            : Column(
                children: [
                  Text(
                    l10n.orderNumberLabel,
                    style: Theme.of(context).textTheme.labelSmall
                        ?.copyWith(color: AppColors.muted),
                  ),
                  Text(
                    loaded.orderNumber,
                    style: const TextStyle(fontWeight: FontWeight.w700),
                  ),
                ],
              ),
        actions: [
          if (loaded != null)
            Padding(
              padding: const EdgeInsetsDirectional.only(end: 16),
              // Shrinks with large text, to leave room for the order number; the
              // tracker below has the status in full size.
              child: ConstrainedBox(
                constraints: BoxConstraints(
                  maxWidth: MediaQuery.sizeOf(context).width * 0.36,
                ),
                child: FittedBox(
                  fit: BoxFit.scaleDown,
                  child: StatusChip(status: loaded.status),
                ),
              ),
            ),
        ],
      ),
      body: switch (order) {
        AsyncValue(:final value?) => RefreshIndicator(
          onRefresh: () => refreshWithFeedback(
            context,
            () => ref.refresh(orderDetailProvider(widget.orderId).future),
          ),
          child: _Details(order: value),
        ),
        AsyncValue(:final error?) => Center(
          child: LoadError(
            error: error,
            onRetry: () => ref.invalidate(orderDetailProvider(widget.orderId)),
            retryKey: const Key('ordersRetryButton'),
            message: _isNotFound(error) ? l10n.errorOrderNotFound : null,
          ),
        ),
        _ => const Center(child: CircularProgressIndicator()),
      },
      bottomNavigationBar: loaded != null && loaded.canRate
          ? SafeArea(
              top: false,
              child: Padding(
                padding: const EdgeInsets.fromLTRB(20, 8, 20, 12),
                child: FilledButton.icon(
                  key: const Key('rateOrderButton'),
                  style: FilledButton.styleFrom(
                    minimumSize: const Size.fromHeight(52),
                  ),
                  onPressed: _rating ? null : () => _rate(loaded),
                  icon: _rating
                      ? const SizedBox.square(
                          dimension: 18,
                          child: CircularProgressIndicator(strokeWidth: 2),
                        )
                      : const Icon(Icons.star_rounded),
                  label: Text(l10n.rateOrder),
                ),
              ),
            )
          : loaded != null && loaded.canCancel
          ? SafeArea(
              top: false,
              child: Padding(
                padding: const EdgeInsets.fromLTRB(20, 8, 20, 12),
                child: OutlinedButton.icon(
                  key: const Key('cancelOrderButton'),
                  style: OutlinedButton.styleFrom(
                    foregroundColor: AppColors.error,
                    side: const BorderSide(color: AppColors.error),
                    minimumSize: const Size.fromHeight(52),
                  ),
                  onPressed: _cancelling ? null : _cancel,
                  icon: _cancelling
                      ? const SizedBox.square(
                          dimension: 18,
                          child: CircularProgressIndicator(strokeWidth: 2),
                        )
                      : const Icon(Icons.close),
                  label: Text(l10n.cancelOrder),
                ),
              ),
            )
          : null,
    );
  }

  static bool _isNotFound(Object error) =>
      error is ApiException && error.code == 'NOT_FOUND';
}

class _Details extends StatelessWidget {
  const _Details({required this.order});

  final Order order;

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final text = Theme.of(context).textTheme;
    final lang = Localizations.localeOf(context).languageCode;
    final details = order.addressDetails;
    final notes = order.notes;
    final rating = order.rating;
    // With large text there is no room for it next to the service name.
    final large = MediaQuery.textScalerOf(context).scale(1) > 1.3;
    final time = Text(
      orderTimeLabel(context, order),
      style: text.bodySmall?.copyWith(color: AppColors.muted),
    );

    return ListView(
      physics: const AlwaysScrollableScrollPhysics(),
      padding: const EdgeInsets.all(20),
      children: [
        BookingCard(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Text(
                l10n.trackingTitle,
                style: text.titleMedium?.copyWith(fontWeight: FontWeight.w700),
              ),
              const SizedBox(height: 12),
              _Tracker(order: order),
            ],
          ),
        ),
        const SizedBox(height: 12),
        if (order.team case final team?) ...[
          TeamCard(key: const Key('trackingTeam'), team: team),
          const SizedBox(height: 12),
        ],
        BookingCard(
          child: Row(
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
                    Text(
                      order.optionLabel.of(lang),
                      style: text.bodySmall?.copyWith(color: AppColors.muted),
                    ),
                    if (large) time,
                  ],
                ),
              ),
              if (!large) time,
            ],
          ),
        ),
        const SizedBox(height: 12),
        BookingCard(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              SummaryRow(
                label: l10n.trackingAddress,
                value: '${order.cityName.of(lang)} — ${order.district}',
              ),
              if (details != null) SummaryRow(label: '', value: details),
              if (notes != null)
                SummaryRow(label: l10n.trackingNotes, value: notes),
              const Divider(height: 24),
              SummaryRow(
                label: l10n.totalInclVat,
                value: priceLabel(l10n, order.price),
                emphasize: true,
              ),
            ],
          ),
        ),
        if (rating != null) ...[
          const SizedBox(height: 12),
          BookingCard(
            key: const Key('yourRating'),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  l10n.yourRating,
                  style: text.titleSmall?.copyWith(fontWeight: FontWeight.w700),
                ),
                const SizedBox(height: 8),
                Stars(value: rating.stars, size: 24),
                if (rating.comment case final comment?) ...[
                  const SizedBox(height: 8),
                  Text(comment, style: text.bodyMedium),
                ],
              ],
            ),
          ),
        ],
      ],
    );
  }
}

/// New → Confirmed → On the way → In progress → Completed, each with the time it was
/// reached. A cancelled order shows the steps it reached, then "Cancelled".
class _Tracker extends StatelessWidget {
  const _Tracker({required this.order});

  final Order order;

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final cancelled = order.status == OrderStatus.cancelled;
    final steps = cancelled
        ? [
            for (final s in trackerSteps)
              if (order.reachedAt(s) != null) s,
            OrderStatus.cancelled,
          ]
        : trackerSteps;
    final current = steps.indexOf(order.status);

    return Column(
      children: [
        for (final (i, step) in steps.indexed)
          _Step(
            status: step,
            state: i < current
                ? _StepState.done
                : i == current
                ? _StepState.current
                : _StepState.todo,
            label: step == OrderStatus.newOrder
                ? l10n.stepReceived
                : statusLabel(l10n, step),
            time: order.reachedAt(step),
            note:
                step == OrderStatus.cancelled &&
                    order.cancellationReason != null
                ? l10n.cancellationReason(order.cancellationReason!)
                : null,
            isLast: i == steps.length - 1,
          ),
      ],
    );
  }
}

enum _StepState { done, current, todo }

class _Step extends StatelessWidget {
  const _Step({
    required this.status,
    required this.state,
    required this.label,
    required this.time,
    required this.isLast,
    this.note,
  });

  final OrderStatus status;
  final _StepState state;
  final String label;
  final DateTime? time;
  final String? note;
  final bool isLast;

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final text = Theme.of(context).textTheme;
    final cancelled = status == OrderStatus.cancelled;
    final accent = cancelled ? StatusColors.cancelledText : AppColors.primary;
    final reached = state != _StepState.todo;
    final at = time;

    final dot = switch (state) {
      _StepState.done => const CircleAvatar(
        radius: 14,
        backgroundColor: AppColors.primary,
        child: Icon(Icons.check, size: 16, color: Colors.white),
      ),
      _StepState.current => Container(
        width: 28,
        height: 28,
        decoration: BoxDecoration(
          shape: BoxShape.circle,
          color: cancelled ? StatusColors.cancelledBg : AppColors.primarySoft,
          border: Border.all(color: accent, width: 2),
        ),
        child: Icon(
          cancelled ? Icons.close : Icons.circle,
          size: cancelled ? 16 : 10,
          color: accent,
        ),
      ),
      _StepState.todo => Container(
        width: 28,
        height: 28,
        decoration: BoxDecoration(
          shape: BoxShape.circle,
          color: AppColors.background,
          border: Border.all(color: AppColors.border, width: 2),
        ),
      ),
    };

    return IntrinsicHeight(
      key: Key('step-${status.api}-${state.name}'),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Column(
            children: [
              dot,
              if (!isLast)
                Expanded(
                  child: Container(
                    width: 2,
                    margin: const EdgeInsets.symmetric(vertical: 4),
                    color: state == _StepState.done
                        ? AppColors.primary
                        : AppColors.border,
                  ),
                ),
            ],
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Padding(
              padding: EdgeInsets.only(top: 3, bottom: isLast ? 0 : 20),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    label,
                    style: text.bodyLarge?.copyWith(
                      fontWeight: reached ? FontWeight.w700 : null,
                      color: state == _StepState.current
                          ? accent
                          : reached
                          ? AppColors.text
                          : AppColors.muted,
                    ),
                  ),
                  if (note != null)
                    Padding(
                      padding: const EdgeInsets.only(top: 4),
                      child: Text(
                        note!,
                        style: text.bodySmall?.copyWith(color: AppColors.muted),
                      ),
                    ),
                ],
              ),
            ),
          ),
          if (at != null)
            Padding(
              padding: const EdgeInsets.only(top: 4),
              child: Text(
                riyadhTimeLabel(l10n, at),
                style: text.bodySmall?.copyWith(
                  color: state == _StepState.current ? accent : AppColors.muted,
                ),
              ),
            ),
        ],
      ),
    );
  }
}

/// Asks before cancelling; returns the reason ('' for none), or null to keep the order.
class _CancelDialog extends StatefulWidget {
  const _CancelDialog();

  @override
  State<_CancelDialog> createState() => _CancelDialogState();
}

class _CancelDialogState extends State<_CancelDialog> {
  final _reason = TextEditingController();

  @override
  void dispose() {
    _reason.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    return AlertDialog(
      title: Text(l10n.cancelDialogTitle),
      content: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Text(l10n.cancelDialogBody),
          const SizedBox(height: 16),
          TextField(
            key: const Key('cancelReasonField'),
            controller: _reason,
            maxLength: 500,
            maxLines: 2,
            decoration: InputDecoration(labelText: l10n.cancelReasonHint),
          ),
        ],
      ),
      actions: [
        TextButton(
          key: const Key('keepOrderButton'),
          onPressed: () => Navigator.pop(context),
          child: Text(l10n.keepOrder),
        ),
        FilledButton(
          key: const Key('confirmCancelButton'),
          style: FilledButton.styleFrom(backgroundColor: AppColors.error),
          onPressed: () => Navigator.pop(context, _reason.text),
          child: Text(l10n.confirmCancel),
        ),
      ],
    );
  }
}

typedef _RatingInput = ({int stars, String comment});

/// M11 · US-21: stars and an optional comment. Returns them, or null if dismissed.
class _RateSheet extends StatefulWidget {
  const _RateSheet({required this.order});

  final Order order;

  @override
  State<_RateSheet> createState() => _RateSheetState();
}

class _RateSheetState extends State<_RateSheet> {
  final _comment = TextEditingController();
  int _stars = 0;

  @override
  void dispose() {
    _comment.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final text = Theme.of(context).textTheme;
    final lang = Localizations.localeOf(context).languageCode;

    return Padding(
      // Keeps the comment field above the keyboard.
      padding: EdgeInsets.fromLTRB(
        20,
        0,
        20,
        20 + MediaQuery.viewInsetsOf(context).bottom,
      ),
      child: SafeArea(
        top: false,
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Text(
              l10n.rateTitle,
              textAlign: TextAlign.center,
              style: text.titleLarge?.copyWith(fontWeight: FontWeight.w700),
            ),
            const SizedBox(height: 4),
            Text(
              '${widget.order.serviceName.of(lang)} • '
              '${widget.order.orderNumber}',
              textAlign: TextAlign.center,
              style: text.bodyMedium?.copyWith(color: AppColors.muted),
            ),
            const SizedBox(height: 20),
            Stars(
              value: _stars,
              size: 44,
              onChanged: (stars) => setState(() => _stars = stars),
            ),
            const SizedBox(height: 20),
            TextField(
              key: const Key('rateCommentField'),
              controller: _comment,
              maxLength: Rating.maxComment,
              minLines: 3,
              maxLines: 5,
              decoration: InputDecoration(hintText: l10n.rateCommentHint),
            ),
            const SizedBox(height: 12),
            FilledButton(
              key: const Key('sendRatingButton'),
              style: FilledButton.styleFrom(
                minimumSize: const Size.fromHeight(52),
              ),
              // A star count is required; the comment is not.
              onPressed: _stars == 0
                  ? null
                  : () => Navigator.pop<_RatingInput>(context, (
                      stars: _stars,
                      comment: _comment.text,
                    )),
              child: Text(l10n.rateSend),
            ),
          ],
        ),
      ),
    );
  }
}
