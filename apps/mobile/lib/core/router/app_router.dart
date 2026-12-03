import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';

import '../../features/account/presentation/account_screen.dart';
import '../../features/auth/application/auth_controller.dart';
import '../../features/auth/presentation/complete_profile_screen.dart';
import '../../features/auth/presentation/login_screen.dart';
import '../../features/auth/presentation/otp_screen.dart';
import '../../features/auth/presentation/splash_screen.dart';
import '../../features/catalog/presentation/service_details_screen.dart';
import '../../features/home/presentation/home_shell.dart';
import '../../features/home/presentation/home_screen.dart';
import '../../features/home/presentation/orders_screen.dart';

const _authPages = {'/login', '/otp'};

/// Guests may browse the catalog (US-04): home and service details need no login.
bool _guestAllowed(String location) =>
    _authPages.contains(location) ||
    location == '/home' ||
    location.startsWith('/services/');

/// The single place that decides which screen fits the auth state:
/// unknown → splash, logged out → home as a guest (other tabs → login),
/// no name yet → complete profile, else home.
final routerProvider = Provider<GoRouter>((ref) {
  // go_router re-runs `redirect` whenever this notifier fires.
  final authChanged = ValueNotifier(0);
  ref.listen(authControllerProvider, (_, _) => authChanged.value++);

  final router = GoRouter(
    initialLocation: '/splash',
    refreshListenable: authChanged,
    redirect: (context, state) {
      final auth = ref.read(authControllerProvider);
      final here = state.matchedLocation;

      if (auth.isLoading || auth.hasError) {
        return here == '/splash' ? null : '/splash';
      }

      final user = auth.value;
      if (user == null) {
        if (here == '/splash') return '/home';
        return _guestAllowed(here) ? null : '/login';
      }
      if (user.needsProfile) {
        return here == '/complete-profile' ? null : '/complete-profile';
      }
      if (_authPages.contains(here) ||
          here == '/splash' ||
          here == '/complete-profile') {
        return '/home';
      }
      return null;
    },
    routes: [
      GoRoute(path: '/splash', builder: (_, _) => const SplashScreen()),
      GoRoute(path: '/login', builder: (_, _) => const LoginScreen()),
      GoRoute(
        path: '/otp',
        redirect: (_, state) => state.extra is String ? null : '/login',
        builder: (_, state) => OtpScreen(phone: state.extra! as String),
      ),
      GoRoute(
        path: '/complete-profile',
        builder: (_, _) => const CompleteProfileScreen(),
      ),
      GoRoute(
        path: '/services/:id',
        builder: (_, state) =>
            ServiceDetailsScreen(serviceId: state.pathParameters['id']!),
      ),
      StatefulShellRoute.indexedStack(
        builder: (_, _, shell) => HomeShell(shell: shell),
        branches: [
          StatefulShellBranch(
            routes: [
              GoRoute(path: '/home', builder: (_, _) => const HomeScreen()),
            ],
          ),
          StatefulShellBranch(
            routes: [
              GoRoute(path: '/orders', builder: (_, _) => const OrdersScreen()),
            ],
          ),
          StatefulShellBranch(
            routes: [
              GoRoute(
                path: '/account',
                builder: (_, _) => const AccountScreen(),
              ),
            ],
          ),
        ],
      ),
    ],
  );
  ref.onDispose(() {
    router.dispose();
    authChanged.dispose();
  });
  return router;
});
