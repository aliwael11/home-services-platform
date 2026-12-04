import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../catalog/domain/catalog.dart';
import '../../orders/application/orders_providers.dart';
import '../data/booking_repository.dart';
import '../domain/booking.dart';

final citiesProvider = FutureProvider<List<City>>(
  (ref) => ref.watch(bookingRepositoryProvider).listCities(),
  retry: (_, _) => null,
);

/// Slots for one date. Auto-disposed so a later visit shows fresh availability (BR-02).
final timeSlotsProvider = FutureProvider.autoDispose
    .family<List<TimeSlot>, DateTime>(
      (ref, date) => ref.watch(bookingRepositoryProvider).timeSlots(date),
      retry: (_, _) => null,
    );

/// The booking in progress, shared by M6 (details) and M7 (review).
class BookingController extends Notifier<BookingDraft?> {
  @override
  BookingDraft? build() => null;

  /// Opening M6 for an option. Coming back to the same option keeps what was entered.
  void start(CatalogService service, ServiceOption option) {
    if (state?.option.id == option.id) return;
    state = BookingDraft(service: service, option: option);
  }

  void update(BookingDraft Function(BookingDraft) change) {
    final draft = state;
    if (draft != null) state = change(draft);
  }

  /// M7 "Confirm". The key is made on the first attempt and reused on every retry,
  /// so a request that reached the server before the network failed is not booked twice.
  Future<PlacedOrder> confirm() async {
    var draft = state!;
    if (draft.idempotencyKey == null) {
      draft = draft.withKey(newIdempotencyKey());
      state = draft;
    }
    final order = await ref
        .read(bookingRepositoryProvider)
        .createOrder(draft.toRequest(), draft.idempotencyKey!);
    // "My Orders" may already be loaded; the new order must show there.
    ref.invalidate(myOrdersProvider);
    return order;
  }

  /// After success: the next booking starts clean.
  void finish() => state = null;
}

final bookingControllerProvider =
    NotifierProvider<BookingController, BookingDraft?>(BookingController.new);
