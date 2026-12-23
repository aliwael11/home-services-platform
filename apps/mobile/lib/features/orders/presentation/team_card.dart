import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:material_ui/material_ui.dart';

import '../../../core/theme/app_colors.dart';
import '../../../l10n/gen/app_localizations.dart';
import '../../auth/domain/saudi_phone.dart';
import '../../booking/presentation/booking_widgets.dart';
import '../data/phone_dialer.dart';
import '../domain/order.dart';

/// M10 · US-29: who is coming, their rating, and a call button while the job is active.
class TeamCard extends ConsumerWidget {
  const TeamCard({super.key, required this.team});

  final OrderTeam team;

  Future<void> _call(BuildContext context, WidgetRef ref, String phone) async {
    final messenger = ScaffoldMessenger.of(context);
    // Local form (05…), kept left to right inside the Arabic sentence.
    final local = SaudiPhone.normalize(phone) ?? phone;
    final number = '\u2066$local\u2069';
    final message = AppLocalizations.of(context).callUnavailable(number);
    if (!await ref.read(phoneDialerProvider).dial(phone)) {
      messenger.showSnackBar(SnackBar(content: Text(message)));
    }
  }

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final l10n = AppLocalizations.of(context);
    final text = Theme.of(context).textTheme;
    // With large text the button goes under the name, so both stay readable.
    final large = MediaQuery.textScalerOf(context).scale(1) > 1.3;
    final average = team.averageRating;

    final button = switch (team.phone) {
      final phone? => FilledButton.icon(
        key: const Key('callTeamButton'),
        style: FilledButton.styleFrom(
          minimumSize: large ? const Size.fromHeight(48) : const Size(0, 48),
        ),
        onPressed: () => _call(context, ref, phone),
        icon: const Icon(Icons.call_outlined, size: 20),
        label: Text(l10n.callTeam),
      ),
      null => null,
    };

    final who = Row(
      children: [
        const CircleAvatar(
          radius: 24,
          backgroundColor: AppColors.primarySoft,
          child: Icon(Icons.engineering_outlined, color: AppColors.primary),
        ),
        const SizedBox(width: 12),
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                team.name,
                style: text.titleSmall?.copyWith(fontWeight: FontWeight.w700),
              ),
              if (average != null)
                Semantics(
                  label: l10n.teamRating(average.toStringAsFixed(1)),
                  excludeSemantics: true,
                  child: Row(
                    children: [
                      const Icon(
                        Icons.star_rounded,
                        size: 18,
                        color: AppColors.accent,
                      ),
                      const SizedBox(width: 4),
                      Text(
                        average.toStringAsFixed(1),
                        style: text.bodySmall?.copyWith(
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                    ],
                  ),
                )
              else
                Text(
                  l10n.trackingTeam,
                  style: text.bodySmall?.copyWith(color: AppColors.muted),
                ),
            ],
          ),
        ),
        if (button != null && !large) ...[const SizedBox(width: 12), button],
      ],
    );

    return BookingCard(
      child: button != null && large
          ? Column(children: [who, const SizedBox(height: 12), button])
          : who,
    );
  }
}
