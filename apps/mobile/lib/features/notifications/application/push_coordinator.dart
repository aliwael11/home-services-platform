import 'dart:async';

import 'package:flutter/foundation.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/router/app_router.dart';
import '../../auth/application/auth_controller.dart';
import '../../orders/application/orders_providers.dart';
import '../data/devices_repository.dart';
import '../data/push_platform.dart';

/// US-20 on the phone:
/// - a logged-in customer's device is registered for notifications (again when the
///   token changes);
/// - tapping an order notification opens that order, also when it started the app;
/// - a notification that arrives while the app is open refreshes the order.
///
/// Created once by the app widget.
class PushCoordinator {
  PushCoordinator(this._ref) {
    final push = _ref.read(pushPlatformProvider);
    _subs = [
      push.taps.listen(_onTap),
      push.messages.listen(_onMessage),
      push.tokens.listen((token) {
        if (_customerId != null) _register(token);
      }),
    ];
    _ref.listen(
      authControllerProvider,
      (_, _) => _onAuth(),
      fireImmediately: true,
    );
    unawaited(push.ready().then((tap) => tap == null ? null : _onTap(tap)));
  }

  final Ref _ref;
  late final List<StreamSubscription<Object>> _subs;
  String? _customerId;

  /// A tap that came while we did not know yet who is logged in (app start).
  String? _pendingOrderId;

  void dispose() {
    for (final s in _subs) {
      s.cancel();
    }
  }

  void _onAuth() {
    final auth = _ref.read(authControllerProvider);
    if (auth.isLoading) return;
    final user = auth.value;
    final customerId = user?.role == 'CUSTOMER' ? user!.id : null;
    if (customerId != null && customerId != _customerId) {
      unawaited(_setUpDevice());
    }
    _customerId = customerId;

    final pending = _pendingOrderId;
    if (pending != null) {
      _pendingOrderId = null;
      _openOrder(pending);
    }
  }

  Future<void> _setUpDevice() async {
    final push = _ref.read(pushPlatformProvider);
    if (!await push.requestPermission()) return;
    final token = await push.getToken();
    if (token != null) await _register(token);
  }

  /// Best effort: without a device the customer still sees updates in the app.
  Future<void> _register(String token) async {
    try {
      await _ref.read(devicesRepositoryProvider).register(token);
    } on Object catch (e) {
      debugPrint('[push] device registration failed: $e');
    }
  }

  static String? _orderId(PushData data) =>
      data['type'] == 'ORDER_STATUS' ? data['orderId'] : null;

  void _onTap(PushData data) {
    final orderId = _orderId(data);
    if (orderId == null) return;
    if (_ref.read(authControllerProvider).isLoading) {
      _pendingOrderId = orderId; // opened after the splash screen
    } else {
      _openOrder(orderId);
    }
  }

  /// Logged out? The router asks for login first, then opens the order.
  void _openOrder(String orderId) {
    _ref.invalidate(orderDetailProvider(orderId));
    _ref.read(routerProvider).go('/orders/$orderId');
  }

  void _onMessage(PushData data) {
    final orderId = _orderId(data);
    if (orderId == null) return;
    _ref.invalidate(myOrdersProvider);
    _ref.invalidate(orderDetailProvider(orderId));
  }
}

final pushCoordinatorProvider = Provider<PushCoordinator>((ref) {
  final coordinator = PushCoordinator(ref);
  ref.onDispose(coordinator.dispose);
  return coordinator;
});
