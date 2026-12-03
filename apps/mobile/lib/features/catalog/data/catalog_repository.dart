import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/network/api_client.dart';
import '../../../core/providers.dart';
import '../domain/catalog.dart';

/// `GET /services` and `GET /services/{id}` (US-04, US-05). Public: no token is sent.
class CatalogRepository {
  CatalogRepository(this._api);

  final ApiClient _api;

  Future<List<CatalogService>> listServices() async {
    final body = await _api.get<Map<String, dynamic>>('/services', auth: false);
    return [
      for (final s in body['data'] as List<dynamic>)
        CatalogService.fromJson(s as Map<String, dynamic>),
    ];
  }

  Future<CatalogService> getService(String id) async => CatalogService.fromJson(
    await _api.get<Map<String, dynamic>>(
      '/services/${Uri.encodeComponent(id)}',
      auth: false,
    ),
  );
}

final catalogRepositoryProvider = Provider<CatalogRepository>(
  (ref) => CatalogRepository(ref.watch(apiClientProvider)),
);
