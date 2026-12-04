import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/network/api_client.dart';
import '../../../core/providers.dart';
import '../domain/order.dart';

/// `GET /orders`, `GET /orders/{id}`, `POST /orders/{id}/cancel`, `POST /orders/{id}/rating`
/// (US-09, US-10, US-11, US-21).
class OrdersRepository {
  OrdersRepository(this._api);

  final ApiClient _api;

  static const pageSize = 20;

  Future<OrderPage> listMine({int page = 1}) async => OrderPage.fromJson(
    await _api.get<Map<String, dynamic>>(
      '/orders',
      query: {'page': page, 'pageSize': pageSize},
    ),
  );

  Future<Order> getMine(String id) async =>
      Order.fromJson(await _api.get<Map<String, dynamic>>('/orders/$id'));

  /// A blank [reason] is sent as none.
  Future<Order> cancel(String id, {String? reason}) async {
    final trimmed = reason?.trim() ?? '';
    return Order.fromJson(
      await _api.post<Map<String, dynamic>>(
        '/orders/$id/cancel',
        data: trimmed.isEmpty ? <String, Object?>{} : {'reason': trimmed},
      ),
    );
  }

  /// A blank [comment] is sent as none.
  Future<Rating> rate(String id, {required int stars, String? comment}) async {
    final trimmed = comment?.trim() ?? '';
    return Rating.fromJson(
      await _api.post<Map<String, dynamic>>(
        '/orders/$id/rating',
        data: {'stars': stars, if (trimmed.isNotEmpty) 'comment': trimmed},
      ),
    );
  }
}

final ordersRepositoryProvider = Provider<OrdersRepository>(
  (ref) => OrdersRepository(ref.watch(apiClientProvider)),
);
