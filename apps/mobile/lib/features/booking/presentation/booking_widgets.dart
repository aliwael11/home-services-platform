import 'package:intl/intl.dart';
import 'package:material_ui/material_ui.dart';

import '../../../core/theme/app_colors.dart';
import '../../../l10n/gen/app_localizations.dart';

/// "10:00" → "10:00 ص" / "10:00 AM"; "14:00" → "2:00 م" / "2:00 PM".
String slotLabel(AppLocalizations l10n, String time) {
  final [h, m] = time.split(':').map(int.parse).toList();
  final hour12 = h % 12 == 0 ? 12 : h % 12;
  final suffix = h < 12 ? l10n.timeAm : l10n.timePm;
  return '$hour12:${m.toString().padLeft(2, '0')} $suffix';
}

/// "Today", "Tomorrow" or the weekday name.
String dayName(BuildContext context, DateTime date, DateTime today) {
  final l10n = AppLocalizations.of(context);
  final diff = date.difference(today).inDays;
  if (diff == 0) return l10n.today;
  if (diff == 1) return l10n.tomorrow;
  return DateFormat('EEEE', _lang(context)).format(date);
}

/// "5 ديسمبر" / "5 December".
String dayMonth(BuildContext context, DateTime date) =>
    dayMonthLabel(_lang(context), date);

/// The day stays in Western digits, like prices and times everywhere else in
/// the app (Arabic `intl` would write "٥ ديسمبر").
String dayMonthLabel(String languageCode, DateTime date) =>
    '${date.day} ${DateFormat('MMMM', languageCode).format(date)}';

String _lang(BuildContext context) =>
    Localizations.localeOf(context).languageCode;

/// 1 Date & place · 2 Payment · 3 Confirmation.
class StepIndicator extends StatelessWidget {
  const StepIndicator({super.key, required this.current});

  /// 1-based.
  final int current;

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final labels = [l10n.stepSchedule, l10n.stepPayment, l10n.stepConfirm];
    final text = Theme.of(context).textTheme;

    return BookingCard(
      // Scales down instead of overflowing on narrow phones or long translations.
      child: FittedBox(
        fit: BoxFit.scaleDown,
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            for (var i = 0; i < labels.length; i++) ...[
              if (i > 0)
                Container(
                  width: 28,
                  height: 1.5,
                  margin: const EdgeInsets.symmetric(horizontal: 8),
                  color: i < current ? AppColors.primary : AppColors.border,
                ),
              CircleAvatar(
                radius: 13,
                backgroundColor: i + 1 < current
                    ? AppColors.primarySoft
                    : i + 1 == current
                    ? AppColors.primary
                    : AppColors.background,
                child: i + 1 < current
                    ? const Icon(
                        Icons.check,
                        size: 16,
                        color: AppColors.primary,
                      )
                    : Text(
                        '${i + 1}',
                        style: text.labelMedium?.copyWith(
                          color: i + 1 == current
                              ? Colors.white
                              : AppColors.muted,
                        ),
                      ),
              ),
              const SizedBox(width: 6),
              Text(
                labels[i],
                style: text.labelMedium?.copyWith(
                  color: i + 1 <= current ? AppColors.primary : AppColors.muted,
                  fontWeight: i + 1 == current ? FontWeight.w700 : null,
                ),
              ),
            ],
          ],
        ),
      ),
    );
  }
}

class BookingCard extends StatelessWidget {
  const BookingCard({super.key, required this.child, this.padding = 16});

  final Widget child;
  final double padding;

  @override
  Widget build(BuildContext context) => Container(
    width: double.infinity,
    padding: EdgeInsets.all(padding),
    decoration: BoxDecoration(
      color: AppColors.surface,
      borderRadius: BorderRadius.circular(AppRadius.card),
      border: Border.all(color: AppColors.border),
    ),
    child: child,
  );
}

/// Label on one side, value on the other (order summary rows).
class SummaryRow extends StatelessWidget {
  const SummaryRow({
    super.key,
    required this.label,
    required this.value,
    this.emphasize = false,
  });

  final String label;
  final String value;
  final bool emphasize;

  @override
  Widget build(BuildContext context) {
    final text = Theme.of(context).textTheme;
    // With large text a long label leaves no room next to it: the value goes below.
    final large = MediaQuery.textScalerOf(context).scale(1) > 1.3;
    final labelText = Text(
      label,
      style: text.bodyMedium?.copyWith(
        color: emphasize ? AppColors.text : AppColors.muted,
        fontWeight: emphasize ? FontWeight.w700 : null,
      ),
    );
    final valueText = Text(
      value,
      textAlign: large ? TextAlign.start : TextAlign.end,
      style: text.bodyMedium?.copyWith(
        fontWeight: FontWeight.w600,
        color: emphasize ? AppColors.primary : AppColors.text,
      ),
    );
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 7),
      child: large
          ? Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [if (label.isNotEmpty) labelText, valueText],
            )
          : Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                labelText,
                const SizedBox(width: 16),
                Expanded(child: valueText),
              ],
            ),
    );
  }
}

/// Full-width primary button pinned to the bottom of the screen.
class BottomAction extends StatelessWidget {
  const BottomAction({
    super.key,
    required this.label,
    required this.onPressed,
    this.busy = false,
    this.buttonKey,
  });

  final String label;
  final VoidCallback? onPressed;
  final bool busy;
  final Key? buttonKey;

  @override
  Widget build(BuildContext context) => Container(
    decoration: const BoxDecoration(
      color: AppColors.surface,
      border: Border(top: BorderSide(color: AppColors.border)),
    ),
    child: SafeArea(
      top: false,
      child: Padding(
        padding: const EdgeInsets.fromLTRB(20, 12, 20, 12),
        child: FilledButton(
          key: buttonKey,
          onPressed: busy ? null : onPressed,
          child: busy
              ? const SizedBox.square(
                  dimension: 22,
                  child: CircularProgressIndicator(
                    strokeWidth: 2.5,
                    color: Colors.white,
                  ),
                )
              : Text(label),
        ),
      ),
    ),
  );
}
