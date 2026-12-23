import 'package:flutter/foundation.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';

import '../auth/application/auth_controller.dart';

/// Remembers on this phone that the welcome slides were shown (US-28).
abstract interface class WelcomeStorage {
  Future<bool> read();
  Future<void> markSeen();
}

/// Not a secret; it uses the storage the app already has, to avoid a new package.
class DeviceWelcomeStorage implements WelcomeStorage {
  const DeviceWelcomeStorage([this._storage = const FlutterSecureStorage()]);

  final FlutterSecureStorage _storage;
  static const _key = 'welcome.seen';

  @override
  Future<bool> read() async => await _storage.read(key: _key) != null;

  @override
  Future<void> markSeen() => _storage.write(key: _key, value: '1');
}

final welcomeStorageProvider = Provider<WelcomeStorage>(
  (_) => const DeviceWelcomeStorage(),
);

/// `false` = show the slides. Someone who logged in has no need for them any more.
class WelcomeSeen extends AsyncNotifier<bool> {
  @override
  Future<bool> build() async {
    ref.listen(authControllerProvider, (_, auth) {
      if (auth.value != null) done();
    }, fireImmediately: true);
    try {
      return await ref.read(welcomeStorageProvider).read();
    } catch (e) {
      debugPrint('[welcome] read failed: $e');
      return true; // never in the way of the app
    }
  }

  Future<void> done() async {
    // Not while build() still reads: its answer would overwrite this one.
    if (await future) return;
    state = const AsyncData(true);
    try {
      await ref.read(welcomeStorageProvider).markSeen();
    } catch (e) {
      debugPrint('[welcome] write failed: $e');
    }
  }
}

final welcomeSeenProvider = AsyncNotifierProvider<WelcomeSeen, bool>(
  WelcomeSeen.new,
  retry: (_, _) => null,
);
