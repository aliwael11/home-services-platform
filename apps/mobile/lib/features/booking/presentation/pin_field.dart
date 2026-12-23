import 'dart:typed_data';

import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:material_ui/material_ui.dart';

import '../../../core/theme/app_colors.dart';
import '../../../l10n/gen/app_localizations.dart';
import '../data/map_picker.dart';
import '../domain/booking.dart';
import 'map_screen.dart';

typedef _Picture = ({GeoPoint point, Size size});

final _previewProvider = FutureProvider.autoDispose
    .family<Uint8List?, _Picture>(
      (ref, p) => ref.watch(mapPickerProvider).preview(p.point, p.size),
      retry: (_, _) => null,
    );

/// US-07 on M6: a button to open the map; then the chosen place, to change or remove.
/// Nothing on a phone without a map.
class PinField extends ConsumerWidget {
  const PinField({
    super.key,
    required this.draft,
    required this.onChange,
    required this.onRemove,
  });

  final BookingDraft draft;
  final VoidCallback onChange;
  final VoidCallback onRemove;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    if (!ref.watch(mapPickerProvider).available) return const SizedBox.shrink();
    final l10n = AppLocalizations.of(context);
    final lang = Localizations.localeOf(context).languageCode;
    final pin = draft.pin;

    if (pin == null) {
      return Padding(
        padding: const EdgeInsets.only(top: 12),
        child: OutlinedButton.icon(
          key: const Key('pickOnMapButton'),
          onPressed: onChange,
          icon: const Icon(Icons.location_on_outlined),
          label: Text(l10n.pickOnMap),
        ),
      );
    }

    return Padding(
      padding: const EdgeInsets.only(top: 12),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Semantics(
            image: true,
            label: l10n.pinSet,
            child: ClipRRect(
              borderRadius: BorderRadius.circular(AppRadius.field),
              child: SizedBox(
                key: const Key('pinPreview'),
                height: 150,
                child: _Preview(point: pin),
              ),
            ),
          ),
          if (draft.pinFarFromCity)
            Padding(
              padding: const EdgeInsets.only(top: 8),
              child: Text(
                l10n.pinFarFromCity(draft.city!.name.of(lang)),
                key: const Key('pinFarWarning'),
                style: const TextStyle(color: AppColors.error),
              ),
            ),
          Wrap(
            spacing: 8,
            children: [
              TextButton.icon(
                key: const Key('changePinButton'),
                onPressed: onChange,
                icon: const Icon(Icons.edit_location_alt_outlined, size: 20),
                label: Text(l10n.changePin),
              ),
              TextButton.icon(
                key: const Key('removePinButton'),
                onPressed: onRemove,
                style: TextButton.styleFrom(foregroundColor: AppColors.error),
                icon: const Icon(Icons.close, size: 20),
                label: Text(l10n.removePin),
              ),
            ],
          ),
        ],
      ),
    );
  }
}

class _Preview extends ConsumerWidget {
  const _Preview({required this.point});

  final GeoPoint point;

  @override
  Widget build(BuildContext context, WidgetRef ref) => LayoutBuilder(
    builder: (context, box) {
      final picture = ref
          .watch(_previewProvider((point: point, size: box.biggest)))
          .value;
      return Stack(
        alignment: Alignment.center,
        fit: StackFit.expand,
        children: [
          // Without internet the pin stays, on a plain background.
          if (picture == null)
            const ColoredBox(color: AppColors.primarySoft)
          else
            Image.memory(picture, fit: BoxFit.cover),
          const Center(child: MapPin()),
        ],
      );
    },
  );
}
