import 'package:dio/dio.dart';

class FieldError {
  const FieldError({required this.field, required this.code, this.message});
  final String field;
  final String code;
  final String? message;
}

/// An error from the API, read from its RFC 9457 Problem Details body.
/// Screens decide what to show by [code] (docs/02-design/api-design.md §5).
class ApiException implements Exception {
  const ApiException({
    required this.code,
    this.status,
    this.title,
    this.retryAfter,
    this.fieldErrors = const [],
  });

  /// Client-side codes for failures that never reached the API.
  static const networkError = 'NETWORK_ERROR';
  static const unknownError = 'UNKNOWN_ERROR';

  final String code;
  final int? status;
  final String? title;
  final Duration? retryAfter;
  final List<FieldError> fieldErrors;

  factory ApiException.fromDio(DioException e) {
    final response = e.response;
    if (response == null) {
      return const ApiException(code: networkError);
    }
    final data = response.data;
    final body = data is Map<String, dynamic>
        ? data
        : const <String, dynamic>{};
    final retryAfter = int.tryParse(
      response.headers.value('retry-after') ?? '',
    );
    final errors = body['errors'];
    return ApiException(
      code: body['code'] as String? ?? unknownError,
      status: response.statusCode,
      title: body['title'] as String?,
      retryAfter: retryAfter == null ? null : Duration(seconds: retryAfter),
      fieldErrors: errors is List
          ? errors
                .whereType<Map<String, dynamic>>()
                .map(
                  (e) => FieldError(
                    field: e['field'] as String? ?? '',
                    code: e['code'] as String? ?? '',
                    message: e['message'] as String?,
                  ),
                )
                .toList()
          : const [],
    );
  }

  @override
  String toString() => 'ApiException($status $code)';
}
