import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';

import '../../../core/theme/app_colors.dart';
import '../../../core/widgets/error_messages.dart';
import '../../../l10n/gen/app_localizations.dart';
import '../../catalog/presentation/catalog_widgets.dart';
import '../application/booking_controller.dart';
import '../domain/booking.dart';
import 'booking_widgets.dart';

/// M7 · US-06: order summary, payment method (cash in Release 1.0) and confirm.
class ReviewScreen extends ConsumerStatefulWidget {
  const ReviewScreen({super.key, required this.serviceId});

  final String serviceId;

  @override
  ConsumerState<ReviewScreen> createState() => _ReviewScreenState();
}

class _ReviewScreenState extends ConsumerState<ReviewScreen> {
  bool _sending = false;
  bool _done = false;
  String? _error;

  Future<void> _confirm() async {
    final l10n = AppLocalizations.of(context);
    setState(() {
      _sending = true;
      _error = null;
    });
    final controller = ref.read(bookingControllerProvider.notifier);
    try {
      final order = await controller.confirm();
      if (!mounted) return;
      _done =
          true; // the draft is cleared next; don't treat that as "no booking"
      context.go('/booking-success', extra: order);
      controller.finish();
    } catch (e) {
      // The key stays, so "Confirm" again is a safe retry (no duplicate order).
      if (mounted) setState(() => _error = errorMessage(l10n, e));
    } finally {
      if (mounted) setState(() => _sending = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final draft = ref.watch(bookingControllerProvider);

    if (_done) return const Scaffold();
    if (draft == null || validateDraft(draft).isNotEmpty) {
      // Opened without a complete booking (e.g. app restored on this page).
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (mounted) context.go('/services/${widget.serviceId}');
      });
      return const Scaffold();
    }

    return Scaffold(
      appBar: AppBar(title: Text(l10n.reviewTitle)),
      body: ListView(
        padding: const EdgeInsets.all(20),
        children: [
          const StepIndicator(current: 2),
          const SizedBox(height: 16),
          OrderSummaryCard.fromDraft(context, draft),
          const SizedBox(height: 24),
          Text(
            l10n.paymentMethodTitle,
            style: Theme.of(context).textTheme.titleMedium
                ?.copyWith(fontWeight: FontWeight.w700),
          ),
          const SizedBox(height: 12),
          _PaymentTile(
            icon: Icons.payments_outlined,
            label: l10n.payCash,
            selected: true,
          ),
          const SizedBox(height: 10),
          // Shown so customers know it is coming; enabled when a gateway is chosen (PRD Q2).
          _PaymentTile(
            icon: Icons.credit_card,
            label: l10n.payOnline,
            selected: false,
            badge: l10n.comingSoon,
          ),
        ],
      ),
      // The error sits right above the button, so it is seen without scrolling.
      bottomNavigationBar: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          if (_error != null)
            Container(
              color: AppColors.surface,
              padding: const EdgeInsets.fromLTRB(20, 12, 20, 0),
              child: Text(
                _error!,
                key: const Key('bookingError'),
                textAlign: TextAlign.center,
                style: const TextStyle(color: AppColors.error),
              ),
            ),
          BottomAction(
            buttonKey: const Key('confirmOrderButton'),
            label: l10n.confirmOrder,
            busy: _sending,
            onPressed: _confirm,
          ),
        ],
      ),
    );
  }
}

/// Service, option, location, time and total. Used by M7 (from the draft) and M8.
class OrderSummaryCard extends StatelessWidget {
  const OrderSummaryCard({
    super.key,
    required this.service,
    required this.option,
    required this.location,
    required this.time,
    required this.total,
    this.title,
    this.hasPin = false,
  });

  factory OrderSummaryCard.fromDraft(BuildContext context, BookingDraft d) {
    final l10n = AppLocalizations.of(context);
    final lang = Localizations.localeOf(context).languageCode;
    return OrderSummaryCard(
      title: l10n.orderSummary,
      hasPin: d.pin != null,
      service: d.service.name.of(lang),
      option: d.option.label.of(lang),
      location: '${d.city!.name.of(lang)} — ${d.district.trim()}',
      time: l10n.summaryDateTime(
        dayName(context, d.date!, bookableDates().first),
        slotLabel(l10n, d.time!),
      ),
      total: priceLabel(l10n, d.option.price),
    );
  }

  final String? title;

  /// US-07: the customer placed the home on the map.
  final bool hasPin;
  final String service;
  final String option;
  final String location;
  final String time;
  final String total;

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    return BookingCard(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          if (title != null) ...[
            Text(
              title!,
              style: Theme.of(context).textTheme.titleMedium
                  ?.copyWith(fontWeight: FontWeight.w700),
            ),
            const Divider(height: 24),
          ],
          SummaryRow(label: l10n.summaryService, value: service),
          SummaryRow(label: l10n.summaryOption, value: option),
          SummaryRow(label: l10n.summaryLocation, value: location),
          if (hasPin)
            SummaryRow(label: l10n.summaryPin, value: l10n.summaryPinSet),
          SummaryRow(label: l10n.summaryTime, value: time),
          const Divider(height: 24),
          SummaryRow(
            key: const Key('summaryTotal'),
            label: l10n.totalInclVat,
            value: total,
            emphasize: true,
          ),
        ],
      ),
    );
  }
}

class _PaymentTile extends StatelessWidget {
  const _PaymentTile({
    required this.icon,
    required this.label,
    required this.selected,
    this.badge,
  });

  final IconData icon;
  final String label;
  final bool selected;
  final String? badge;

  @override
  Widget build(BuildContext context) {
    final enabled = badge == null;
    return Opacity(
      opacity: enabled ? 1 : 0.55,
      child: Container(
        padding: const EdgeInsets.all(14),
        decoration: BoxDecoration(
          color: AppColors.surface,
          borderRadius: BorderRadius.circular(AppRadius.card),
          border: Border.all(
            color: selected ? AppColors.primary : AppColors.border,
            width: selected ? 2 : 1,
          ),
        ),
        child: Row(
          children: [
            Icon(icon, color: AppColors.primary),
            const SizedBox(width: 12),
            Expanded(
              child: Text(
                label,
                style: const TextStyle(fontWeight: FontWeight.w600),
              ),
            ),
            if (badge != null)
              Container(
                padding: const EdgeInsets.symmetric(
                  horizontal: 10,
                  vertical: 4,
                ),
                decoration: BoxDecoration(
                  color: AppColors.background,
                  borderRadius: BorderRadius.circular(20),
                ),
                child: Text(badge!, style: const TextStyle(fontSize: 12)),
              )
            else
              Icon(
                selected ? Icons.radio_button_checked : Icons.radio_button_off,
                color: AppColors.primary,
              ),
          ],
        ),
      ),
    );
  }
}
