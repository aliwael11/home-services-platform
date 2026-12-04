import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/network/api_client.dart';
import '../../../core/providers.dart';
import '../../../core/storage/token_storage.dart';
import '../domain/app_user.dart';

class LoginResult {
  const LoginResult({required this.user, required this.isNewUser});
  final AppUser user;
  final bool isNewUser;
}

/// Auth endpoints (US-01, US-03). Saves and clears the session tokens.
class AuthRepository {
  AuthRepository(this._api, this._storage);

  final ApiClient _api;
  final TokenStorage _storage;

  Future<bool> hasSession() async => await _storage.read() != null;

  Future<void> requestOtp(String phone) =>
      _api.post<void>('/auth/otp/request', data: {'phone': phone}, auth: false);

  Future<LoginResult> verifyOtp(String phone, String code) async {
    final body = await _api.post<Map<String, dynamic>>(
      '/auth/otp/verify',
      data: {'phone': phone, 'code': code},
      auth: false,
    );
    await _storage.write(
      StoredTokens(
        accessToken: body['accessToken'] as String,
        refreshToken: body['refreshToken'] as String,
      ),
    );
    return LoginResult(
      user: AppUser.fromJson(body['user'] as Map<String, dynamic>),
      isNewUser: body['isNewUser'] as bool,
    );
  }

  /// Revokes the session on the server, then always forgets it locally,
  /// even if the server can't be reached (the user asked to log out).
  /// [deviceToken] (this phone's push token) is removed on the server too.
  Future<void> logout({String? deviceToken}) async {
    final tokens = await _storage.read();
    try {
      if (tokens != null) {
        await _api.post<void>(
          '/auth/logout',
          data: {
            'refreshToken': tokens.refreshToken,
            'deviceToken': ?deviceToken,
          },
        );
      }
    } catch (_) {
      // Best effort: the refresh token expires on its own in 30 days at most.
    } finally {
      await _storage.clear();
    }
  }

  Future<void> clearSession() => _storage.clear();
}

final authRepositoryProvider = Provider<AuthRepository>(
  (ref) => AuthRepository(
    ref.watch(apiClientProvider),
    ref.watch(tokenStorageProvider),
  ),
);
