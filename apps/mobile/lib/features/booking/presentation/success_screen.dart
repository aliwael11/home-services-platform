import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';

import '../../../core/theme/app_colors.dart';
import '../../../core/widgets/brand_header.dart';
import '../../../l10n/gen/app_localizations.dart';
import '../../catalog/presentation/catalog_widgets.dart';
import '../domain/booking.dart';
import 'booking_widgets.dart';
import 'review_screen.dart';

/// M8 · US-06 / US-25: the order was created; shows its number and opens its tracking.
class SuccessScreen extends StatelessWidget {
  const SuccessScreen({super.key, required this.order});

  final PlacedOrder order;

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final text = Theme.of(context).textTheme;
    final lang = Localizations.localeOf(context).languageCode;

    return Scaffold(
      body: SafeArea(
        child: ListView(
          padding: const EdgeInsets.all(20),
          children: [
            const BrandHeader(),
            const SizedBox(height: 32),
            const Center(
              child: CircleAvatar(
                radius: 40,
                backgroundColor: AppColors.primarySoft,
                child: Icon(Icons.check, size: 40, color: AppColors.primary),
              ),
            ),
            const SizedBox(height: 20),
            Text(
              l10n.successTitle,
              textAlign: TextAlign.center,
              style: text.headlineSmall?.copyWith(fontWeight: FontWeight.w700),
            ),
            const SizedBox(height: 8),
            Text(
              l10n.successBody,
              textAlign: TextAlign.center,
              style: text.bodyMedium?.copyWith(color: AppColors.muted),
            ),
            const SizedBox(height: 16),
            Center(
              child: Container(
                padding: const EdgeInsets.symmetric(
                  horizontal: 18,
                  vertical: 8,
                ),
                decoration: BoxDecoration(
                  color: AppColors.primarySoft,
                  borderRadius: BorderRadius.circular(24),
                ),
                child: Text.rich(
                  TextSpan(
                    children: [
                      TextSpan(text: '${l10n.orderNumberLabel}  '),
                      TextSpan(
                        text: order.orderNumber,
                        style: const TextStyle(fontWeight: FontWeight.w700),
                      ),
                    ],
                  ),
                  key: const Key('orderNumber'),
                  style: text.titleSmall?.copyWith(color: AppColors.primary),
                ),
              ),
            ),
            const SizedBox(height: 24),
            OrderSummaryCard(
              service: order.serviceName.of(lang),
              option: order.optionLabel.of(lang),
              location: '${order.cityName.of(lang)} — ${order.district}',
              time: l10n.summaryDateTime(
                dayName(context, order.scheduledDate, bookableDates().first),
                slotLabel(l10n, order.timeSlot),
              ),
              total: priceLabel(l10n, order.quotedPrice),
            ),
          ],
        ),
      ),
      bottomNavigationBar: SafeArea(
        child: Padding(
          padding: const EdgeInsets.fromLTRB(20, 8, 20, 12),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              FilledButton(
                key: const Key('trackOrderButton'),
                onPressed: () => context.go('/orders/${order.id}'),
                child: Text(l10n.trackOrder),
              ),
              const SizedBox(height: 10),
              OutlinedButton(
                key: const Key('backHomeButton'),
                onPressed: () => context.go('/home'),
                child: Text(l10n.backToHome),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
