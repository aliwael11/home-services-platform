import 'dart:async';

import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:material_ui/material_ui.dart';

import '../../../core/network/api_exception.dart';
import '../../../core/providers.dart';
import '../../account/data/profile_repository.dart';
import '../../notifications/data/devices_repository.dart';
import '../data/auth_repository.dart';
import '../domain/app_user.dart';

/// Who is using the app. `null` user = logged out.
/// The router watches this to decide which screen to show.
class AuthController extends AsyncNotifier<AppUser?> {
  @override
  Future<AppUser?> build() async {
    final sub = ref
        .read(apiClientProvider)
        .sessionExpired
        .listen((_) => state = const AsyncData(null));
    ref.onDispose(sub.cancel);

    final auth = ref.read(authRepositoryProvider);
    if (!await auth.hasSession()) return null;
    try {
      final user = await ref.read(profileRepositoryProvider).getMe();
      _applyLocale(user);
      return user;
    } on ApiException catch (e) {
      if (e.status == 401) {
        await auth.clearSession();
        return null;
      }
      rethrow; // e.g. offline: the splash screen offers a retry
    }
  }

  /// Called by the OTP screen after a successful verification.
  void loggedIn(AppUser user) {
    _applyLocale(user);
    state = AsyncData(user);
  }

  void userUpdated(AppUser user) {
    _applyLocale(user);
    state = AsyncData(user);
  }

  Future<void> logout() async {
    final devices = ref.read(devicesRepositoryProvider);
    await ref
        .read(authRepositoryProvider)
        .logout(deviceToken: devices.lastRegistered);
    devices.lastRegistered = null;
    state = const AsyncData(null);
  }

  /// US-23. Throws when the server refuses (e.g. an open order): the user stays logged in.
  Future<void> deleteAccount() async {
    await ref.read(profileRepositoryProvider).deleteMe();
    // The server already ended the session and removed the push token.
    await ref.read(authRepositoryProvider).clearSession();
    ref.read(devicesRepositoryProvider).lastRegistered = null;
    state = const AsyncData(null);
  }

  void _applyLocale(AppUser user) =>
      ref.read(localeProvider.notifier).set(Locale(user.preferredLocale));
}

final authControllerProvider = AsyncNotifierProvider<AuthController, AppUser?>(
  AuthController.new,
  // No silent automatic retries: the splash screen shows the error and a retry button.
  retry: (_, _) => null,
);
