import 'package:flutter/foundation.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/network/api_client.dart';
import '../../../core/providers.dart';

/// `POST /me/devices` (US-20): this phone gets the customer's order notifications.
class DevicesRepository {
  DevicesRepository(this._api);

  final ApiClient _api;

  /// The token this phone last registered, sent with logout so the server
  /// stops pushing to a signed-out phone.
  String? lastRegistered;

  Future<void> register(String token) async {
    await _api.post<void>(
      '/me/devices',
      data: {'token': token, 'platform': platformName(defaultTargetPlatform)},
    );
    lastRegistered = token;
  }

  /// The API's `Platform` enum.
  static String platformName(TargetPlatform platform) =>
      platform == TargetPlatform.iOS ? 'IOS' : 'ANDROID';
}

final devicesRepositoryProvider = Provider<DevicesRepository>(
  (ref) => DevicesRepository(ref.watch(apiClientProvider)),
);
