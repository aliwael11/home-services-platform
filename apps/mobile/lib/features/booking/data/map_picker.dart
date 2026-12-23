import 'package:flutter/foundation.dart';
import 'package:flutter/gestures.dart';
import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../domain/booking.dart';

/// Why "My current location" gave nothing.
enum LocationProblem implements Exception { denied, unavailable }

/// The map on screen, once it is ready.
abstract class MapHandle {
  /// The place under the pin (the middle of the map).
  Future<GeoPoint> center();

  Future<void> moveTo(GeoPoint point);
}

/// The phone's map, kept behind an interface so that Android can use another one
/// (ADR-0009) and tests can fake it.
abstract class MapPicker {
  /// `false` hides the map: booking works with the typed address alone.
  bool get available;

  /// A map around [start], [meters] wide.
  Widget map({
    required GeoPoint start,
    required double meters,
    required ValueChanged<MapHandle> onReady,
  });

  /// Asks for permission the first time. Throws a [LocationProblem].
  Future<GeoPoint> currentLocation();

  /// A PNG picture centered on [point], or `null` when there is none (no internet).
  Future<Uint8List?> preview(GeoPoint point, Size size);
}

/// Apple's map, answered by `ios/Runner/MapBridge.swift`.
class AppleMapPicker implements MapPicker {
  const AppleMapPicker();

  static const _channel = MethodChannel('altamayoz/location');

  @override
  bool get available => !kIsWeb && defaultTargetPlatform == TargetPlatform.iOS;

  @override
  Widget map({
    required GeoPoint start,
    required double meters,
    required ValueChanged<MapHandle> onReady,
  }) => UiKitView(
    viewType: 'altamayoz/map',
    creationParams: {...start.toJson(), 'meters': meters},
    creationParamsCodec: const StandardMessageCodec(),
    gestureRecognizers: const {Factory(EagerGestureRecognizer.new)},
    onPlatformViewCreated: (id) =>
        onReady(_AppleMap(MethodChannel('altamayoz/map_$id'))),
  );

  @override
  Future<GeoPoint> currentLocation() async {
    try {
      return _point(await _channel.invokeMapMethod('current'));
    } on PlatformException catch (e) {
      throw e.code == 'denied'
          ? LocationProblem.denied
          : LocationProblem.unavailable;
    }
  }

  @override
  Future<Uint8List?> preview(GeoPoint point, Size size) =>
      _channel.invokeMethod('snapshot', {
        ...point.toJson(),
        'width': size.width,
        'height': size.height,
      });
}

class _AppleMap implements MapHandle {
  const _AppleMap(this._channel);

  final MethodChannel _channel;

  @override
  Future<GeoPoint> center() async =>
      _point(await _channel.invokeMapMethod('center'));

  @override
  Future<void> moveTo(GeoPoint point) =>
      _channel.invokeMethod('moveTo', point.toJson());
}

/// Six decimals (about 10 cm), as the database stores them.
GeoPoint _point(Map<String, dynamic>? raw) {
  double round(Object? v) => double.parse((v! as double).toStringAsFixed(6));
  return GeoPoint(round(raw!['latitude']), round(raw['longitude']));
}

final mapPickerProvider = Provider<MapPicker>((_) => const AppleMapPicker());
