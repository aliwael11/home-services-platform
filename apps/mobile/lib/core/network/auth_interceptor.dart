import 'package:dio/dio.dart';

import '../storage/token_storage.dart';

/// Adds the access token to requests and refreshes it once when the API says it expired.
///
/// It is a [QueuedInterceptor]: requests pass through one at a time, so ten parallel
/// requests that all get `AUTH_TOKEN_EXPIRED` cause a single refresh, not ten.
/// (A second refresh with the same refresh token would look like token theft to the API
/// and revoke the whole session, see ADR-0004.)
class AuthInterceptor extends QueuedInterceptor {
  AuthInterceptor({
    required this._storage,
    required this._plainDio,
    required this._onSessionExpired,
  });

  /// Put `true` in `Options.extra` for calls that must not carry a token (login, refresh).
  static const skipAuth = 'skipAuth';
  static const _retried = 'authRetried';

  final TokenStorage _storage;

  /// A Dio without this interceptor, for refresh and retry (calling the intercepted Dio from
  /// inside a queued interceptor would wait for itself forever).
  final Dio _plainDio;
  final void Function() _onSessionExpired;

  @override
  Future<void> onRequest(
    RequestOptions options,
    RequestInterceptorHandler handler,
  ) async {
    if (options.extra[skipAuth] != true) {
      final tokens = await _storage.read();
      if (tokens != null) {
        options.headers['Authorization'] = 'Bearer ${tokens.accessToken}';
      }
    }
    handler.next(options);
  }

  @override
  Future<void> onError(
    DioException err,
    ErrorInterceptorHandler handler,
  ) async {
    final options = err.requestOptions;
    if (await _isSessionGone(err)) {
      await _storage.clear();
      _onSessionExpired();
      return handler.next(err);
    }
    if (!_isExpiredToken(err) ||
        options.extra[_retried] == true ||
        options.extra[skipAuth] == true) {
      return handler.next(err);
    }

    final stored = await _storage.read();
    if (stored == null) {
      _onSessionExpired();
      return handler.next(err);
    }

    var tokens = stored;
    // If another queued request already refreshed, just retry with the new token.
    if (_bearer(options) == stored.accessToken) {
      final result = await _refresh(stored.refreshToken);
      switch (result) {
        case _Refreshed(:final value):
          tokens = value;
        case _Rejected():
          await _storage.clear();
          _onSessionExpired();
          return handler.next(err);
        case _Failed(:final error):
          return handler.next(error); // e.g. offline: keep the session
      }
    }

    options.extra[_retried] = true;
    options.headers['Authorization'] = 'Bearer ${tokens.accessToken}';
    try {
      handler.resolve(await _plainDio.fetch<dynamic>(options));
    } on DioException catch (e) {
      handler.next(e);
    }
  }

  /// The API refuses a token that has not expired: the account was deleted (US-23) or
  /// disabled, maybe from another phone. A refresh would fail too, so log out now.
  Future<bool> _isSessionGone(DioException err) async {
    final data = err.response?.data;
    if (err.response?.statusCode != 401 ||
        data is! Map ||
        data['code'] != 'UNAUTHORIZED') {
      return false;
    }
    final sent = _bearer(err.requestOptions);
    return sent != null && sent == (await _storage.read())?.accessToken;
  }

  bool _isExpiredToken(DioException err) {
    final data = err.response?.data;
    return err.response?.statusCode == 401 &&
        data is Map &&
        data['code'] == 'AUTH_TOKEN_EXPIRED';
  }

  String? _bearer(RequestOptions options) {
    final header = options.headers['Authorization'];
    return header is String && header.startsWith('Bearer ')
        ? header.substring(7)
        : null;
  }

  Future<_RefreshResult> _refresh(String refreshToken) async {
    try {
      final res = await _plainDio.post<Map<String, dynamic>>(
        '/auth/refresh',
        data: {'refreshToken': refreshToken},
      );
      final body = res.data!;
      final tokens = StoredTokens(
        accessToken: body['accessToken'] as String,
        refreshToken: body['refreshToken'] as String,
      );
      await _storage.write(tokens);
      return _Refreshed(tokens);
    } on DioException catch (e) {
      final status = e.response?.statusCode;
      return status == 401 || status == 403 ? const _Rejected() : _Failed(e);
    }
  }
}

sealed class _RefreshResult {
  const _RefreshResult();
}

class _Refreshed extends _RefreshResult {
  const _Refreshed(this.value);
  final StoredTokens value;
}

class _Rejected extends _RefreshResult {
  const _Rejected();
}

class _Failed extends _RefreshResult {
  const _Failed(this.error);
  final DioException error;
}
