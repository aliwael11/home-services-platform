import 'package:altamayoz_app/core/network/api_exception.dart';
import 'package:altamayoz_app/core/providers.dart';
import 'package:altamayoz_app/core/storage/token_storage.dart';
import 'package:altamayoz_app/features/account/data/profile_repository.dart';
import 'package:altamayoz_app/features/auth/data/auth_repository.dart';
import 'package:altamayoz_app/features/auth/domain/app_user.dart';
import 'package:flutter_riverpod/misc.dart';

const testCode = '123456';

/// A tiny in-memory "server": one customer, one valid code.
class FakeBackend {
  FakeBackend({this.user, this.loggedIn = false, this.newUserLocale = 'ar'});

  final String newUserLocale;

  AppUser? user;
  bool loggedIn;
  final requestedOtps = <String>[];
  int logoutCalls = 0;
  ApiException? nextError;

  AppUser _customer(String phone) => user ??= AppUser(
    id: 'u1',
    role: 'CUSTOMER',
    phone: '+966${phone.substring(1)}',
    preferredLocale: newUserLocale,
  );

  void _throwIfQueued() {
    final e = nextError;
    nextError = null;
    if (e != null) throw e;
  }
}

class FakeAuthRepository implements AuthRepository {
  FakeAuthRepository(this.backend);
  final FakeBackend backend;

  @override
  Future<bool> hasSession() async => backend.loggedIn;

  @override
  Future<void> requestOtp(String phone) async {
    backend._throwIfQueued();
    backend.requestedOtps.add(phone);
  }

  @override
  Future<LoginResult> verifyOtp(String phone, String code) async {
    backend._throwIfQueued();
    if (code != testCode) {
      throw const ApiException(code: 'AUTH_INVALID_OTP', status: 401);
    }
    final isNew = backend.user == null;
    backend.loggedIn = true;
    return LoginResult(user: backend._customer(phone), isNewUser: isNew);
  }

  @override
  Future<void> logout() async {
    backend.logoutCalls++;
    backend.loggedIn = false;
  }

  @override
  Future<void> clearSession() async => backend.loggedIn = false;
}

class FakeProfileRepository implements ProfileRepository {
  FakeProfileRepository(this.backend);
  final FakeBackend backend;

  @override
  Future<AppUser> getMe() async {
    backend._throwIfQueued();
    return backend.user!;
  }

  @override
  Future<AppUser> updateMe({String? fullName, String? preferredLocale}) async {
    backend._throwIfQueued();
    return backend.user = backend.user!.copyWith(
      fullName: fullName,
      preferredLocale: preferredLocale,
    );
  }
}

List<Override> fakeOverrides(FakeBackend backend) => [
  tokenStorageProvider.overrideWithValue(InMemoryTokenStorage()),
  authRepositoryProvider.overrideWithValue(FakeAuthRepository(backend)),
  profileRepositoryProvider.overrideWithValue(FakeProfileRepository(backend)),
];
