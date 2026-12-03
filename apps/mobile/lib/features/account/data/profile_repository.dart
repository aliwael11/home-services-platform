import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/network/api_client.dart';
import '../../../core/providers.dart';
import '../../auth/domain/app_user.dart';

/// `GET /me` and `PATCH /me` (US-02).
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
}

final profileRepositoryProvider = Provider<ProfileRepository>(
  (ref) => ProfileRepository(ref.watch(apiClientProvider)),
);
