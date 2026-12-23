import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';

import '../../../core/theme/app_colors.dart';
import '../../../l10n/gen/app_localizations.dart';
import '../application/booking_controller.dart';
import '../data/map_picker.dart';
import '../domain/booking.dart';
import 'booking_widgets.dart';

/// Abha, for a city without a center.
const _fallback = GeoPoint(18.2164, 42.5044);

/// US-07: the map moves under a fixed pin. Returns the chosen [GeoPoint], or nothing on back.
class MapScreen extends ConsumerStatefulWidget {
  const MapScreen({super.key});

  @override
  ConsumerState<MapScreen> createState() => _MapScreenState();
}

class _MapScreenState extends ConsumerState<MapScreen> {
  late final GeoPoint? _pin;
  late final GeoPoint _start;
  MapHandle? _map;
  bool _locating = false;

  @override
  void initState() {
    super.initState();
    final draft = ref.read(bookingControllerProvider);
    _pin = draft?.pin;
    _start = _pin ?? draft?.city?.center ?? _fallback;
  }

  void _say(String text) => ScaffoldMessenger.of(context)
    ..hideCurrentSnackBar()
    ..showSnackBar(SnackBar(content: Text(text)));

  Future<void> _goToMe() async {
    final l10n = AppLocalizations.of(context);
    setState(() => _locating = true);
    try {
      final here = await ref.read(mapPickerProvider).currentLocation();
      await _map?.moveTo(here);
    } on LocationProblem catch (problem) {
      if (!mounted) return;
      _say(switch (problem) {
        LocationProblem.denied => l10n.errorLocationDenied,
        LocationProblem.unavailable => l10n.errorLocationUnavailable,
      });
    } finally {
      if (mounted) setState(() => _locating = false);
    }
  }

  Future<void> _confirm() async {
    final point = await _map!.center();
    if (!mounted) return;
    // Nobody moved the map: this is the city's center, not a home.
    if (_pin == null && point.kmTo(_start) < 0.03) {
      _say(AppLocalizations.of(context).mapHint);
      return;
    }
    context.pop(point);
  }

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    return Scaffold(
      appBar: AppBar(title: Text(l10n.mapTitle)),
      body: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(20, 4, 20, 12),
            child: Text(
              l10n.mapHint,
              textAlign: TextAlign.center,
              style: const TextStyle(color: AppColors.muted),
            ),
          ),
          Expanded(
            child: Stack(
              alignment: Alignment.center,
              children: [
                Positioned.fill(
                  child: ref
                      .read(mapPickerProvider)
                      .map(
                        start: _start,
                        meters: _pin == null ? 5000 : 500,
                        onReady: (map) => setState(() => _map = map),
                      ),
                ),
                const MapPin(),
                PositionedDirectional(
                  end: 16,
                  top: 16,
                  child: FilledButton.icon(
                    key: const Key('myLocationButton'),
                    style: FilledButton.styleFrom(
                      backgroundColor: AppColors.surface,
                      foregroundColor: AppColors.primary,
                      disabledBackgroundColor: AppColors.surface,
                      minimumSize: const Size(0, 44),
                      elevation: 2,
                    ),
                    onPressed: _map == null || _locating ? null : _goToMe,
                    icon: _locating
                        ? const SizedBox.square(
                            dimension: 18,
                            child: CircularProgressIndicator(strokeWidth: 2),
                          )
                        : const Icon(Icons.my_location, size: 20),
                    label: Text(l10n.myLocation),
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
      bottomNavigationBar: BottomAction(
        buttonKey: const Key('confirmPinButton'),
        label: l10n.confirmPin,
        onPressed: _map == null ? null : _confirm,
      ),
    );
  }
}

/// The pin, with its tip exactly on the middle of the box around it.
class MapPin extends StatelessWidget {
  const MapPin({super.key});

  static const _size = 48.0;

  @override
  Widget build(BuildContext context) => const IgnorePointer(
    child: Padding(
      // The icon's tip is 2/24 above its bottom edge.
      padding: EdgeInsets.only(bottom: _size * 20 / 24),
      child: Icon(
        Icons.location_on,
        size: _size,
        color: AppColors.primary,
        shadows: [Shadow(blurRadius: 6, color: Colors.black26)],
      ),
    ),
  );
}
