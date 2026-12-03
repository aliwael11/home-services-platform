import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/network/api_client.dart';
import '../../../core/providers.dart';
import '../domain/booking.dart';

/// `GET /cities`, `GET /time-slots`, `POST /orders` (US-06).
class BookingRepository {
  BookingRepository(this._api);

  final ApiClient _api;

  Future<List<City>> listCities() async {
    final body = await _api.get<Map<String, dynamic>>('/cities', auth: false);
    return [
      for (final c in body['data'] as List<dynamic>)
        City.fromJson(c as Map<String, dynamic>),
    ];
  }

  Future<List<TimeSlot>> timeSlots(DateTime date) async {
    final body = await _api.get<Map<String, dynamic>>(
      '/time-slots',
      auth: false,
      query: {'date': apiDate(date)},
    );
    return [
      for (final s in body['slots'] as List<dynamic>)
        TimeSlot.fromJson(s as Map<String, dynamic>),
    ];
  }

  /// Retrying with the same [idempotencyKey] never creates a second order.
  Future<PlacedOrder> createOrder(
    Map<String, Object?> request,
    String idempotencyKey,
  ) async => PlacedOrder.fromJson(
    await _api.post<Map<String, dynamic>>(
      '/orders',
      data: request,
      headers: {'Idempotency-Key': idempotencyKey},
    ),
  );
}

final bookingRepositoryProvider = Provider<BookingRepository>(
  (ref) => BookingRepository(ref.watch(apiClientProvider)),
);
