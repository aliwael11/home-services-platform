import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

/// Opens the phone's dialer (US-29), behind an interface so tests can fake it.
abstract class PhoneDialer {
  /// `false` when this device can't call: a simulator, some tablets, or Android until
  /// its side is written (#147).
  Future<bool> dial(String e164);
}

/// Answered by `ios/Runner/PhoneBridge.swift`.
class DevicePhoneDialer implements PhoneDialer {
  const DevicePhoneDialer();

  static const _channel = MethodChannel('altamayoz/phone');

  @override
  Future<bool> dial(String e164) async {
    try {
      return await _channel.invokeMethod<bool>('dial', e164) ?? false;
    } on PlatformException {
      return false;
    } on MissingPluginException {
      return false;
    }
  }
}

final phoneDialerProvider = Provider<PhoneDialer>(
  (_) => const DevicePhoneDialer(),
);
