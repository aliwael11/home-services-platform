import 'dart:async';

import 'package:flutter/foundation.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

/// The data keys of a notification (US-20), e.g.
/// `{type: ORDER_STATUS, orderId: ..., status: ON_THE_WAY}`.
typedef PushData = Map<String, String>;

/// The device's push service, kept behind an interface so tests can fake it.
abstract class PushPlatform {
  /// Dart is listening: returns the tap that opened the app, if any.
  Future<PushData?> ready();

  /// Asks the user once (the OS remembers the answer). `false` = no notifications.
  Future<bool> requestPermission();

  /// This device's push token, or `null` when there is none (simulator without APNs, denied).
  Future<String?> getToken();

  /// A new token, when the OS rotates it.
  Stream<String> get tokens;

  /// A notification that arrived while the app was open.
  Stream<PushData> get messages;

  /// The user tapped a notification while the app was running.
  Stream<PushData> get taps;
}

/// `altamayoz/push`, answered by `ios/Runner/PushBridge.swift`. Firebase Messaging
/// replaces the native side in Phase 4; this interface stays.
///
/// Platforms without the bridge (Android for now) get no token and no events.
class MethodChannelPushPlatform implements PushPlatform {
  MethodChannelPushPlatform([
    this._channel = const MethodChannel('altamayoz/push'),
  ]) {
    _channel.setMethodCallHandler(_onCall);
  }

  final MethodChannel _channel;
  final _tokens = StreamController<String>.broadcast();
  final _messages = StreamController<PushData>.broadcast();
  final _taps = StreamController<PushData>.broadcast();

  Future<void> _onCall(MethodCall call) async {
    switch (call.method) {
      case 'onToken':
        _tokens.add(call.arguments as String);
      case 'onMessage':
        _messages.add(_data(call.arguments));
      case 'onTap':
        _taps.add(_data(call.arguments));
    }
  }

  static PushData _data(Object? raw) => {
    for (final e in (raw as Map? ?? const {}).entries) '${e.key}': '${e.value}',
  };

  Future<T?> _invoke<T>(String method) async {
    try {
      return await _channel.invokeMethod<T>(method);
    } on MissingPluginException {
      return null;
    } on PlatformException catch (e) {
      debugPrint('[push] $method failed: ${e.message}');
      return null;
    }
  }

  @override
  Future<PushData?> ready() async {
    final raw = await _invoke<Object>('ready');
    return raw == null ? null : _data(raw);
  }

  @override
  Future<bool> requestPermission() async =>
      await _invoke<bool>('requestPermission') ?? false;

  @override
  Future<String?> getToken() => _invoke<String>('getToken');

  @override
  Stream<String> get tokens => _tokens.stream;

  @override
  Stream<PushData> get messages => _messages.stream;

  @override
  Stream<PushData> get taps => _taps.stream;
}

/// Overridden in tests with a fake.
final pushPlatformProvider = Provider<PushPlatform>(
  (ref) => MethodChannelPushPlatform(),
);
