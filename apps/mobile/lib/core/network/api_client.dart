import 'dart:async';

import 'package:dio/dio.dart';

import '../config/app_config.dart';
import '../storage/token_storage.dart';
import 'api_exception.dart';
import 'auth_interceptor.dart';

/// The only way the app talks to the API. Repositories use it; widgets never do.
/// Every failure is thrown as an [ApiException].
class ApiClient {
  ApiClient({
    required TokenStorage storage,
    String baseUrl = AppConfig.apiBaseUrl,
    HttpClientAdapter? adapter,
  }) {
    final options = BaseOptions(
      baseUrl: baseUrl,
      connectTimeout: const Duration(seconds: 10),
      receiveTimeout: const Duration(seconds: 20),
      contentType: Headers.jsonContentType,
      responseType: ResponseType.json,
    );
    final plain = Dio(options);
    _dio = Dio(options);
    if (adapter != null) {
      plain.httpClientAdapter = adapter;
      _dio.httpClientAdapter = adapter;
    }
    _dio.interceptors.add(
      AuthInterceptor(
        storage: storage,
        plainDio: plain,
        onSessionExpired: () => _sessionExpired.add(null),
      ),
    );
  }

  late final Dio _dio;
  final _sessionExpired = StreamController<void>.broadcast();

  /// Fires when the refresh token is rejected: the user must log in again.
  Stream<void> get sessionExpired => _sessionExpired.stream;

  Future<T> get<T>(
    String path, {
    bool auth = true,
    Map<String, Object?>? query,
  }) => _send(
    () => _dio.get<T>(path, queryParameters: query, options: _options(auth)),
  );

  Future<T> post<T>(
    String path, {
    Object? data,
    bool auth = true,
    Map<String, String>? headers,
  }) => _send(
    () => _dio.post<T>(path, data: data, options: _options(auth, headers)),
  );

  Future<T> patch<T>(String path, {Object? data}) =>
      _send(() => _dio.patch<T>(path, data: data));

  Future<void> delete(String path) =>
      _send<dynamic>(() => _dio.delete<dynamic>(path));

  Options _options(bool auth, [Map<String, String>? headers]) =>
      Options(extra: {AuthInterceptor.skipAuth: !auth}, headers: headers);

  Future<T> _send<T>(Future<Response<T>> Function() request) async {
    try {
      final response = await request();
      return response.data as T;
    } on DioException catch (e) {
      throw ApiException.fromDio(e);
    }
  }

  void dispose() {
    _sessionExpired.close();
    _dio.close();
  }
}
