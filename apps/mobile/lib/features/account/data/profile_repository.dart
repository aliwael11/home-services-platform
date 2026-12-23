import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/network/api_client.dart';
import '../../../core/providers.dart';
import '../../auth/domain/app_user.dart';

/// `GET /me`, `PATCH /me` (US-02) and `DELETE /me` (US-23).
class ProfileRepository {
  ProfileRepository(this._api);

  final ApiClient _api;

  Future<AppUser> getMe() async =>
      AppUser.fromJson(await _api.get<Map<String, dynamic>>('/me'));

  Future<AppUser> updateMe({String? fullName, String? preferredLocale}) async {
    final body = await _api.patch<Map<String, dynamic>>(
      '/me',
      data: {'fullName': ?fullName, 'preferredLocale': ?preferredLocale},
    );
    return AppUser.fromJson(body);
  }

  Future<void> deleteMe() => _api.delete('/me');
}

final profileRepositoryProvider = Provider<ProfileRepository>(
  (ref) => ProfileRepository(ref.watch(apiClientProvider)),
);
