import 'package:material_ui/material_ui.dart';

import '../../core/theme/app_colors.dart';
import '../../l10n/gen/app_localizations.dart';

/// The living room of the M1 design.
class HomePicture extends StatelessWidget {
  const HomePicture({super.key});

  @override
  Widget build(BuildContext context) => ClipRRect(
    borderRadius: BorderRadius.circular(AppRadius.card),
    child: Image.asset('assets/images/welcome_home.jpg', fit: BoxFit.cover),
  );
}

/// A day and a time, picked. Drawn with the app's own shapes, like [TrackingPicture].
class BookingPicture extends StatelessWidget {
  const BookingPicture({super.key});

  @override
  Widget build(BuildContext context) => _Frame(
    child: Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        const Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            _Tile(Icons.home_outlined),
            _Tile(Icons.water_drop_outlined, selected: true),
            _Tile(Icons.pest_control),
          ],
        ),
        const SizedBox(height: 12),
        Container(
          width: 236,
          padding: const EdgeInsets.all(14),
          decoration: _card,
          child: Column(
            children: [
              const Row(
                children: [
                  Icon(Icons.calendar_month, color: AppColors.primary),
                  SizedBox(width: 10),
                  _Line(90),
                  Spacer(),
                  Icon(Icons.schedule, color: AppColors.accent),
                ],
              ),
              const SizedBox(height: 12),
              for (var row = 0; row < 3; row++)
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    for (var day = 0; day < 7; day++)
                      _Day(selected: row == 1 && day == 3),
                  ],
                ),
            ],
          ),
        ),
      ],
    ),
  );
}

/// The steps of an order, with the names the tracking page uses.
class TrackingPicture extends StatelessWidget {
  const TrackingPicture({super.key});

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final steps = [
      (Icons.event_available, l10n.statusConfirmed, true),
      (Icons.local_shipping_outlined, l10n.statusOnTheWay, true),
      (Icons.cleaning_services, l10n.statusInProgress, false),
      (Icons.verified_outlined, l10n.statusCompleted, false),
    ];
    return _Frame(
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 22, vertical: 8),
        decoration: _card,
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            for (final (icon, name, reached) in steps)
              Padding(
                padding: const EdgeInsets.symmetric(vertical: 7),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    CircleAvatar(
                      radius: 17,
                      backgroundColor: reached
                          ? AppColors.primary
                          : AppColors.background,
                      child: Icon(
                        icon,
                        size: 18,
                        color: reached ? Colors.white : AppColors.muted,
                      ),
                    ),
                    const SizedBox(width: 12),
                    Text(
                      name,
                      style: TextStyle(
                        fontSize: 14,
                        fontWeight: reached ? FontWeight.w700 : FontWeight.w400,
                        color: reached ? AppColors.text : AppColors.muted,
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

final _card = BoxDecoration(
  color: AppColors.surface,
  borderRadius: BorderRadius.circular(AppRadius.card),
  border: Border.all(color: AppColors.border),
);

/// A picture, not text: it shrinks to fit, and larger text settings don't change it.
class _Frame extends StatelessWidget {
  const _Frame({required this.child});

  final Widget child;

  @override
  Widget build(BuildContext context) => DecoratedBox(
    decoration: BoxDecoration(
      color: AppColors.primarySoft,
      borderRadius: BorderRadius.circular(AppRadius.card),
    ),
    child: Padding(
      padding: const EdgeInsets.all(16),
      child: MediaQuery.withNoTextScaling(child: FittedBox(child: child)),
    ),
  );
}

class _Tile extends StatelessWidget {
  const _Tile(this.icon, {this.selected = false});

  final IconData icon;
  final bool selected;

  @override
  Widget build(BuildContext context) => Container(
    width: 68,
    height: 56,
    margin: const EdgeInsets.symmetric(horizontal: 6),
    decoration: _card.copyWith(
      color: selected ? AppColors.primary : AppColors.surface,
    ),
    child: Icon(icon, color: selected ? Colors.white : AppColors.primary),
  );
}

class _Day extends StatelessWidget {
  const _Day({required this.selected});

  final bool selected;

  @override
  Widget build(BuildContext context) => Container(
    width: 22,
    height: 22,
    margin: const EdgeInsets.symmetric(vertical: 3),
    decoration: BoxDecoration(
      color: selected ? AppColors.primary : AppColors.background,
      borderRadius: BorderRadius.circular(6),
    ),
    child: selected
        ? const Icon(Icons.check, size: 16, color: Colors.white)
        : null,
  );
}

class _Line extends StatelessWidget {
  const _Line(this.width);

  final double width;

  @override
  Widget build(BuildContext context) => Container(
    width: width,
    height: 8,
    decoration: BoxDecoration(
      color: AppColors.border,
      borderRadius: BorderRadius.circular(4),
    ),
  );
}
