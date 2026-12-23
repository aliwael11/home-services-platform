import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';

import '../../features/account/presentation/account_screen.dart';
import '../../features/account/presentation/delete_account_screen.dart';
import '../../features/auth/application/auth_controller.dart';
import '../../features/auth/presentation/complete_profile_screen.dart';
import '../../features/auth/presentation/login_screen.dart';
import '../../features/auth/presentation/otp_screen.dart';
import '../../features/auth/presentation/splash_screen.dart';
import '../../features/booking/domain/booking.dart';
import '../../features/booking/presentation/booking_screen.dart';
import '../../features/booking/presentation/map_screen.dart';
import '../../features/booking/presentation/review_screen.dart';
import '../../features/booking/presentation/success_screen.dart';
import '../../features/catalog/presentation/service_details_screen.dart';
import '../../features/home/presentation/home_shell.dart';
import '../../features/home/presentation/home_screen.dart';
import '../../features/legal/legal_screen.dart';
import '../../features/legal/legal_text.dart';
import '../../features/orders/presentation/my_orders_screen.dart';
import '../../features/orders/presentation/order_tracking_screen.dart';
import '../../features/welcome/welcome_screen.dart';
import '../../features/welcome/welcome_seen.dart';

const _authPages = {'/login', '/otp'};
const _deleteAccount = '/account/delete';

/// Open to everyone, over any screen (US-24).
const _legalPages = {'/legal/privacy', '/legal/terms'};

final _serviceDetails = RegExp(r'^/services/[^/]+$');

/// Guests may browse the catalog (US-04): home and service details need no login.
/// Booking (`/services/:id/book`) does.
bool _guestAllowed(String location) =>
    _authPages.contains(location) ||
    location == '/home' ||
    location == '/welcome' ||
    _serviceDetails.hasMatch(location);

/// The single place that decides which screen fits the auth state:
/// unknown → splash, logged out → home as a guest (other pages → login), with the
/// welcome slides before it the first time (US-28),
/// no name yet → complete profile, else home.
///
/// When a guest is sent to login, the page they wanted is remembered and opened
/// after login (US-06: "asked to log in and then returned to the booking").
final routerProvider = Provider<GoRouter>((ref) {
  // go_router re-runs `redirect` whenever this notifier fires.
  final authChanged = ValueNotifier(0);
  String? afterLogin;
  ref.listen(authControllerProvider, (_, _) => authChanged.value++);
  ref.listen(welcomeSeenProvider, (_, _) => authChanged.value++);

  final router = GoRouter(
    initialLocation: '/splash',
    refreshListenable: authChanged,
    redirect: (context, state) {
      final auth = ref.read(authControllerProvider);
      final here = state.matchedLocation;

      if (auth.isLoading || auth.hasError) {
        return here == '/splash' ? null : '/splash';
      }

      if (_legalPages.contains(here)) return null;

      final user = auth.value;
      if (user == null) {
        if (here == '/splash') {
          final welcome = ref.read(welcomeSeenProvider);
          if (welcome.isLoading) return null;
          return welcome.value == false ? '/welcome' : '/home';
        }
        if (_guestAllowed(here)) {
          // Back to browsing: forget the page that asked for login.
          if (!_authPages.contains(here)) afterLogin = null;
          return null;
        }
        // After a deletion the next login must not open the delete screen again.
        afterLogin = here == _deleteAccount ? null : state.uri.toString();
        return '/login';
      }
      if (user.needsProfile) {
        return here == '/complete-profile' ? null : '/complete-profile';
      }
      // First redirect after login: open the page the guest asked for. (go_router
      // checks the page under the pushed login screens here, often /home.)
      final pending = afterLogin;
      if (pending != null) {
        afterLogin = null;
        if (pending != state.uri.toString()) return pending;
      }
      if (_authPages.contains(here) ||
          here == '/splash' ||
          here == '/welcome' ||
          here == '/complete-profile') {
        return '/home';
      }
      return null;
    },
    routes: [
      GoRoute(path: '/splash', builder: (_, _) => const SplashScreen()),
      GoRoute(path: '/welcome', builder: (_, _) => const WelcomeScreen()),
      for (final page in LegalPage.values)
        GoRoute(
          path: '/legal/${page.name}',
          builder: (_, _) => LegalScreen(page: page),
        ),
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
        routes: [
          GoRoute(
            path: 'book',
            builder: (_, state) => BookingScreen(
              serviceId: state.pathParameters['id']!,
              optionId: state.uri.queryParameters['option'],
            ),
            routes: [
              GoRoute(path: 'map', builder: (_, _) => const MapScreen()),
              GoRoute(
                path: 'review',
                builder: (_, state) =>
                    ReviewScreen(serviceId: state.pathParameters['id']!),
              ),
            ],
          ),
        ],
      ),
      GoRoute(
        path: '/booking-success',
        redirect: (_, state) => state.extra is PlacedOrder ? null : '/home',
        builder: (_, state) =>
            SuccessScreen(order: state.extra! as PlacedOrder),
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
              GoRoute(
                path: '/orders',
                builder: (_, _) => const MyOrdersScreen(),
                routes: [
                  // Inside the tab, so the bottom bar stays and back returns to the list.
                  GoRoute(
                    path: ':id',
                    builder: (_, state) => OrderTrackingScreen(
                      orderId: state.pathParameters['id']!,
                    ),
                  ),
                ],
              ),
            ],
          ),
          StatefulShellBranch(
            routes: [
              GoRoute(
                path: '/account',
                builder: (_, _) => const AccountScreen(),
                routes: [
                  GoRoute(
                    path: 'delete',
                    builder: (_, _) => const DeleteAccountScreen(),
                  ),
                ],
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
