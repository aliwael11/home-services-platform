import 'package:altamayoz_app/core/network/api_client.dart';
import 'package:altamayoz_app/core/network/api_exception.dart';
import 'package:altamayoz_app/core/storage/token_storage.dart';
import 'package:flutter_test/flutter_test.dart';

import '../helpers/fake_http_adapter.dart';

void main() {
  late InMemoryTokenStorage storage;

  setUp(() async {
    storage = InMemoryTokenStorage();
    await storage.write(
      const StoredTokens(
        accessToken: 'old-access',
        refreshToken: 'old-refresh',
      ),
    );
  });

  ApiClient client(FakeHttpAdapter adapter) =>
      ApiClient(storage: storage, baseUrl: 'http://api.test', adapter: adapter);

  test('sends the access token', () async {
    final adapter = FakeHttpAdapter(
      (_) => const FakeResponse(200, {'ok': true}),
    );
    await client(adapter).get<Map<String, dynamic>>('/me');
    expect(
      adapter.requests.single.headers['Authorization'],
      'Bearer old-access',
    );
  });

  test('does not send a token on public calls', () async {
    final adapter = FakeHttpAdapter((_) => const FakeResponse(204));
    await client(adapter).post<void>('/auth/otp/request', auth: false);
    expect(adapter.requests.single.headers['Authorization'], isNull);
  });

  test('refreshes an expired access token once and retries', () async {
    final adapter = FakeHttpAdapter((req) {
      if (req.path == '/auth/refresh') {
        return const FakeResponse(200, {
          'accessToken': 'new-access',
          'refreshToken': 'new-refresh',
          'expiresIn': 900,
        });
      }
      return req.headers['Authorization'] == 'Bearer new-access'
          ? const FakeResponse(200, {'id': 'u1'})
          : FakeResponse(401, problem(401, 'AUTH_TOKEN_EXPIRED'));
    });

    final api = client(adapter);
    final results = await Future.wait([
      api.get<Map<String, dynamic>>('/me'),
      api.get<Map<String, dynamic>>('/me'),
      api.get<Map<String, dynamic>>('/me'),
    ]);

    expect(results.map((r) => r['id']), everyElement('u1'));
    expect(
      adapter.requests.where((r) => r.path == '/auth/refresh'),
      hasLength(1),
    );
    final stored = await storage.read();
    expect(stored?.refreshToken, 'new-refresh');
  });

  test('ends the session at once when the account is gone (US-23)', () async {
    final adapter = FakeHttpAdapter(
      (_) => FakeResponse(401, problem(401, 'UNAUTHORIZED')),
    );
    final api = client(adapter);
    final expired = expectLater(api.sessionExpired, emits(null));
    await expectLater(
      api.get<Map<String, dynamic>>('/orders'),
      throwsA(isA<ApiException>()),
    );
    await expired;
    expect(await storage.read(), isNull);
    expect(adapter.requests, hasLength(1)); // no useless refresh
  });

  test('ends the session when the refresh token is rejected', () async {
    final adapter = FakeHttpAdapter(
      (req) => req.path == '/auth/refresh'
          ? FakeResponse(401, problem(401, 'AUTH_INVALID_REFRESH_TOKEN'))
          : FakeResponse(401, problem(401, 'AUTH_TOKEN_EXPIRED')),
    );
    final api = client(adapter);
    final expired = expectLater(api.sessionExpired, emits(null));

    await expectLater(
      api.get<Map<String, dynamic>>('/me'),
      throwsA(
        isA<ApiException>().having((e) => e.code, 'code', 'AUTH_TOKEN_EXPIRED'),
      ),
    );
    await expired;
    expect(await storage.read(), isNull);
  });

  test(
    'turns Problem Details into ApiException with retry-after and field errors',
    () async {
      final adapter = FakeHttpAdapter(
        (_) => const FakeResponse(
          429,
          {
            'type': 'x',
            'title': 'Too many requests',
            'status': 429,
            'code': 'RATE_LIMITED',
            'errors': [
              {'field': 'phone', 'code': 'INVALID_FORMAT'},
            ],
          },
          {'retry-after': '42'},
        ),
      );
      await expectLater(
        client(adapter).post<void>('/auth/otp/request', auth: false),
        throwsA(
          isA<ApiException>()
              .having((e) => e.code, 'code', 'RATE_LIMITED')
              .having((e) => e.status, 'status', 429)
              .having(
                (e) => e.retryAfter,
                'retryAfter',
                const Duration(seconds: 42),
              )
              .having((e) => e.fieldErrors.single.field, 'field', 'phone'),
        ),
      );
    },
  );
}
