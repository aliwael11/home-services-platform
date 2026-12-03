import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../data/catalog_repository.dart';
import '../domain/catalog.dart';

/// All visible services, loaded once. Pull to refresh invalidates it.
final servicesProvider = FutureProvider<List<CatalogService>>(
  (ref) => ref.watch(catalogRepositoryProvider).listServices(),
  // Errors show a retry button instead of silent automatic retries.
  retry: (_, _) => null,
);

/// One service, fetched fresh when its details page opens (prices may have changed).
final serviceProvider = FutureProvider.autoDispose
    .family<CatalogService, String>(
      (ref, id) => ref.watch(catalogRepositoryProvider).getService(id),
      retry: (_, _) => null,
    );
