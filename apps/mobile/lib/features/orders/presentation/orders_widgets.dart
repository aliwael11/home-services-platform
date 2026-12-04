import 'package:material_ui/material_ui.dart';

import '../../../core/theme/app_colors.dart';
import '../../../l10n/gen/app_localizations.dart';
import '../../booking/domain/booking.dart';
import '../../booking/presentation/booking_widgets.dart';
import '../domain/order.dart';

String statusLabel(AppLocalizations l10n, OrderStatus status) =>
    switch (status) {
      OrderStatus.newOrder => l10n.statusNew,
      OrderStatus.confirmed => l10n.statusConfirmed,
      OrderStatus.onTheWay => l10n.statusOnTheWay,
      OrderStatus.inProgress => l10n.statusInProgress,
      OrderStatus.completed => l10n.statusCompleted,
      OrderStatus.cancelled => l10n.statusCancelled,
    };

/// (text, background) for a status, from the design tokens.
(Color, Color) statusColors(OrderStatus status) => switch (status) {
  OrderStatus.newOrder => (StatusColors.newText, StatusColors.newBg),
  OrderStatus.confirmed => (
    StatusColors.confirmedText,
    StatusColors.confirmedBg,
  ),
  OrderStatus.onTheWay => (StatusColors.onTheWayText, StatusColors.onTheWayBg),
  OrderStatus.inProgress => (
    StatusColors.inProgressText,
    StatusColors.inProgressBg,
  ),
  OrderStatus.completed => (
    StatusColors.completedText,
    StatusColors.completedBg,
  ),
  OrderStatus.cancelled => (
    StatusColors.cancelledText,
    StatusColors.cancelledBg,
  ),
};

class StatusChip extends StatelessWidget {
  const StatusChip({super.key, required this.status});

  final OrderStatus status;

  @override
  Widget build(BuildContext context) {
    final (fg, bg) = statusColors(status);
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 5),
      decoration: BoxDecoration(
        color: bg,
        borderRadius: BorderRadius.circular(20),
      ),
      child: Text(
        statusLabel(AppLocalizations.of(context), status),
        style: Theme.of(context).textTheme.labelMedium
            ?.copyWith(color: fg, fontWeight: FontWeight.w600),
      ),
    );
  }
}

/// "Tomorrow, 10:00 AM" / "Saturday, 9:00 AM".
String orderTimeLabel(BuildContext context, Order order) {
  final l10n = AppLocalizations.of(context);
  return l10n.summaryDateTime(
    dayName(context, order.scheduledDate, riyadhToday()),
    slotLabel(l10n, order.timeSlot),
  );
}

/// A moment shown as Riyadh local time, e.g. "9:15 AM" (Riyadh is UTC+3, no DST).
String riyadhTimeLabel(AppLocalizations l10n, DateTime moment) {
  final r = moment.toUtc().add(const Duration(hours: 3));
  final hhmm =
      '${r.hour.toString().padLeft(2, '0')}:${r.minute.toString().padLeft(2, '0')}';
  return slotLabel(l10n, hhmm);
}

/// One to five gold stars (US-21). With [onChanged], each star is a button that sets the
/// rating; without it, they only show [value].
class Stars extends StatelessWidget {
  const Stars({super.key, required this.value, this.size = 20, this.onChanged});

  final int value;
  final double size;
  final ValueChanged<int>? onChanged;

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final onChanged = this.onChanged;
    final stars = [
      for (var i = 1; i <= 5; i++)
        if (onChanged == null)
          _star(i)
        else
          IconButton(
            key: Key('star-$i'),
            tooltip: l10n.rateStarsLabel(i),
            onPressed: () => onChanged(i),
            icon: _star(i),
          ),
    ];
    return onChanged == null
        ? Semantics(
            label: l10n.rateStarsLabel(value),
            excludeSemantics: true,
            child: Row(mainAxisSize: MainAxisSize.min, children: stars),
          )
        : Row(mainAxisAlignment: MainAxisAlignment.center, children: stars);
  }

  Widget _star(int i) => Icon(
    i <= value ? Icons.star_rounded : Icons.star_outline_rounded,
    size: size,
    // Empty stars stay gold while picking, so the five targets are easy to see.
    color: i <= value || onChanged != null
        ? AppColors.accent
        : AppColors.border,
  );
}
