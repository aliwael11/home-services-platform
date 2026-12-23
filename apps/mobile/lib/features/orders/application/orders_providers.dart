import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../auth/application/auth_controller.dart';
import '../data/orders_repository.dart';
import '../domain/order.dart';

/// The pages of "My Orders" loaded so far, newest first.
class MyOrders {
  const MyOrders({
    required this.orders,
    required this.page,
    required this.hasMore,
  });

  static const empty = MyOrders(orders: [], page: 0, hasMore: false);

  final List<Order> orders;
  final int page;
  final bool hasMore;

  List<Order> get current => [
    for (final o in orders)
      if (o.status.isActive) o,
  ];
  List<Order> get past => [
    for (final o in orders)
      if (!o.status.isActive) o,
  ];
}

/// M9 · US-09. Starts over for each user, so one customer never sees another's list.
class MyOrdersController extends AsyncNotifier<MyOrders> {
  bool _loadingMore = false;

  @override
  Future<MyOrders> build() async {
    final userId = ref.watch(
      authControllerProvider.select((auth) => auth.value?.id),
    );
    if (userId == null) return MyOrders.empty;
    return _fetch(const [], 1);
  }

  Future<MyOrders> _fetch(List<Order> before, int page) async {
    final next = await ref.read(ordersRepositoryProvider).listMine(page: page);
    return MyOrders(
      orders: [...before, ...next.orders],
      page: next.page,
      hasMore: next.hasMore,
    );
  }

  /// Pull to refresh: back to the first page.
  Future<void> refresh() async {
    ref.invalidateSelf();
    await future;
  }

  /// The next page, if any. A failed page keeps what is already shown.
  Future<void> loadMore() async {
    final current = state.value;
    if (current == null || !current.hasMore || _loadingMore) return;
    _loadingMore = true;
    try {
      state = AsyncData(await _fetch(current.orders, current.page + 1));
    } finally {
      _loadingMore = false;
    }
  }

  /// US-11. Updates the list and the open details; errors go to the caller.
  Future<Order> cancel(String orderId, {String? reason}) async {
    final cancelled = await ref
        .read(ordersRepositoryProvider)
        .cancel(orderId, reason: reason);
    ref.invalidate(orderDetailProvider(orderId));
    replace(cancelled);
    return cancelled;
  }

  /// Puts a newer copy of an order in the list, if the list is loaded and has it.
  void replace(Order order) {
    final current = state.value;
    if (current == null) return;
    state = AsyncData(
      MyOrders(
        orders: [for (final o in current.orders) o.id == order.id ? order : o],
        page: current.page,
        hasMore: current.hasMore,
      ),
    );
  }

  /// US-21. Reloads the open details, which then show the rating; errors go to the caller.
  Future<void> rate(
    String orderId, {
    required int stars,
    String? comment,
  }) async {
    await ref
        .read(ordersRepositoryProvider)
        .rate(orderId, stars: stars, comment: comment);
    ref.invalidate(orderDetailProvider(orderId));
  }
}

final myOrdersProvider = AsyncNotifierProvider<MyOrdersController, MyOrders>(
  MyOrdersController.new,
  // Errors show a retry button instead of silent automatic retries.
  retry: (_, _) => null,
);

/// M10 · US-10: one order with its timeline. The list gets the same copy, so it never
/// shows an older status than the order screen (#118).
final orderDetailProvider = FutureProvider.autoDispose.family<Order, String>((
  ref,
  id,
) async {
  final order = await ref.watch(ordersRepositoryProvider).getMine(id);
  // `exists`: opening an order from a push must not load the whole list.
  if (ref.mounted && ref.read(myOrdersProvider.exists)) {
    ref.read(myOrdersProvider.notifier).replace(order);
  }
  return order;
}, retry: (_, _) => null);
