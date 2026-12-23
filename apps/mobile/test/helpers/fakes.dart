import 'package:altamayoz_app/core/network/api_exception.dart';
import 'package:altamayoz_app/core/providers.dart';
import 'package:altamayoz_app/core/storage/token_storage.dart';
import 'package:altamayoz_app/features/account/data/profile_repository.dart';
import 'package:altamayoz_app/features/auth/data/auth_repository.dart';
import 'package:altamayoz_app/features/auth/domain/app_user.dart';
import 'package:altamayoz_app/features/booking/data/booking_repository.dart';
import 'package:altamayoz_app/features/booking/data/map_picker.dart';
import 'package:altamayoz_app/features/booking/domain/booking.dart';
import 'package:altamayoz_app/features/catalog/data/catalog_repository.dart';
import 'package:altamayoz_app/features/catalog/domain/catalog.dart';
import 'package:altamayoz_app/features/orders/data/phone_dialer.dart';
import 'package:altamayoz_app/features/orders/data/orders_repository.dart';
import 'package:altamayoz_app/features/orders/domain/order.dart';
import 'package:altamayoz_app/features/notifications/data/devices_repository.dart';
import 'package:altamayoz_app/features/notifications/data/push_platform.dart';
import 'package:altamayoz_app/features/welcome/welcome_seen.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_riverpod/misc.dart';

import 'dart:async';
import 'dart:typed_data';

const testCode = '123456';

/// A tiny in-memory "server": one customer, one valid code.
class FakeBackend {
  FakeBackend({this.user, this.loggedIn = false, this.newUserLocale = 'ar'});

  final String newUserLocale;

  AppUser? user;
  bool loggedIn;
  final requestedOtps = <String>[];
  int logoutCalls = 0;
  int deleteCalls = 0;

  /// The `deviceToken` sent with each logout.
  final logoutDeviceTokens = <String?>[];
  ApiException? nextError;

  /// Thrown by the next catalog call (kept apart from [nextError], which auth calls use).
  ApiException? nextCatalogError;
  List<CatalogService> services = sampleServices;

  /// Booking: errors for the next `POST /orders` calls, in order.
  final bookingErrors = <ApiException>[];
  final orderRequests = <({Map<String, Object?> body, String key})>[];

  /// Slot times reported as unavailable, for any date.
  Set<String> fullSlots = {};

  /// My orders, newest first, with their timelines.
  List<Order> orders = [];

  /// Thrown by the next orders call.
  ApiException? nextOrdersError;
  final cancelRequests = <({String id, String? reason})>[];
  final rateRequests = <({String id, int stars, String? comment})>[];

  /// Push tokens sent to `POST /me/devices`.
  final registeredDevices = <String>[];
  final push = FakePushPlatform();
  final map = FakeMapPicker();
  final dialer = FakePhoneDialer();

  /// Most tests start after the welcome slides.
  final welcome = FakeWelcomeStorage(seen: true);

  AppUser _customer(String phone) => user ??= AppUser(
    id: 'u1',
    role: 'CUSTOMER',
    phone: '+966${phone.substring(1)}',
    preferredLocale: newUserLocale,
  );

  void _throwIfQueued() {
    final e = nextError;
    nextError = null;
    if (e != null) throw e;
  }
}

class FakeAuthRepository implements AuthRepository {
  FakeAuthRepository(this.backend);
  final FakeBackend backend;

  @override
  Future<bool> hasSession() async => backend.loggedIn;

  @override
  Future<void> requestOtp(String phone) async {
    backend._throwIfQueued();
    backend.requestedOtps.add(phone);
  }

  @override
  Future<LoginResult> verifyOtp(String phone, String code) async {
    backend._throwIfQueued();
    if (code != testCode) {
      throw const ApiException(code: 'AUTH_INVALID_OTP', status: 401);
    }
    final isNew = backend.user == null;
    backend.loggedIn = true;
    return LoginResult(user: backend._customer(phone), isNewUser: isNew);
  }

  @override
  Future<void> logout({String? deviceToken}) async {
    backend.logoutCalls++;
    backend.logoutDeviceTokens.add(deviceToken);
    backend.loggedIn = false;
  }

  @override
  Future<void> clearSession() async => backend.loggedIn = false;
}

class FakeProfileRepository implements ProfileRepository {
  FakeProfileRepository(this.backend);
  final FakeBackend backend;

  @override
  Future<AppUser> getMe() async {
    backend._throwIfQueued();
    return backend.user!;
  }

  @override
  Future<AppUser> updateMe({String? fullName, String? preferredLocale}) async {
    backend._throwIfQueued();
    return backend.user = backend.user!.copyWith(
      fullName: fullName,
      preferredLocale: preferredLocale,
    );
  }

  @override
  Future<void> deleteMe() async {
    backend.deleteCalls++;
    backend._throwIfQueued();
    backend.user = null;
  }
}

class FakeCatalogRepository implements CatalogRepository {
  FakeCatalogRepository(this.backend);
  final FakeBackend backend;

  void _throwIfQueued() {
    final e = backend.nextCatalogError;
    backend.nextCatalogError = null;
    if (e != null) throw e;
  }

  @override
  Future<List<CatalogService>> listServices() async {
    _throwIfQueued();
    return backend.services;
  }

  @override
  Future<CatalogService> getService(String id) async {
    _throwIfQueued();
    return backend.services.firstWhere(
      (s) => s.id == id,
      orElse: () => throw const ApiException(code: 'NOT_FOUND', status: 404),
    );
  }
}

const sampleCities = [
  City(
    id: 'c-abha',
    name: LocalizedText(ar: 'أبها', en: 'Abha'),
    center: GeoPoint(18.216, 42.504),
  ),
  City(
    id: 'c-khamis',
    name: LocalizedText(ar: 'خميس مشيط', en: 'Khamis Mushait'),
  ),
];

class FakeBookingRepository implements BookingRepository {
  FakeBookingRepository(this.backend);
  final FakeBackend backend;

  @override
  Future<List<City>> listCities() async => sampleCities;

  @override
  Future<List<TimeSlot>> timeSlots(DateTime date) async => [
    for (final t in ['08:00', '10:00', '12:00', '14:00', '16:00', '18:00'])
      TimeSlot(time: t, available: !backend.fullSlots.contains(t)),
  ];

  @override
  Future<PlacedOrder> createOrder(
    Map<String, Object?> request,
    String idempotencyKey,
  ) async {
    backend.orderRequests.add((body: request, key: idempotencyKey));
    if (backend.bookingErrors.isNotEmpty) {
      throw backend.bookingErrors.removeAt(0);
    }
    final option = backend.services
        .expand((s) => s.options.map((o) => (s, o)))
        .firstWhere((p) => p.$2.id == request['serviceOptionId']);
    final address = request['address']! as Map<String, Object?>;
    final city = sampleCities.firstWhere((c) => c.id == address['cityId']);
    final number = 'TM-${1001 + backend.orders.length}';
    final scheduled = DateTime.parse('${request['scheduledDate']}T00:00:00Z');
    final created = DateTime.utc(2026, 12, 4, 9);
    backend.orders.insert(
      0,
      Order(
        id: 'order-${backend.orders.length + 1}',
        orderNumber: number,
        status: OrderStatus.newOrder,
        serviceName: option.$1.name,
        optionLabel: option.$2.label,
        icon: option.$1.icon,
        cityName: city.name,
        district: address['district']! as String,
        scheduledDate: scheduled,
        timeSlot: request['timeSlot']! as String,
        quotedPrice: option.$2.price,
        createdAt: created,
        history: [
          StatusChange(
            from: null,
            to: OrderStatus.newOrder,
            changedAt: created,
          ),
        ],
      ),
    );
    return PlacedOrder(
      id: backend.orders.first.id,
      orderNumber: number,
      serviceName: option.$1.name,
      optionLabel: option.$2.label,
      cityName: city.name,
      district: address['district']! as String,
      scheduledDate: scheduled,
      timeSlot: request['timeSlot']! as String,
      quotedPrice: option.$2.price,
    );
  }
}

/// `GET /orders` pages, details and cancel, over [FakeBackend.orders].
class FakeOrdersRepository implements OrdersRepository {
  FakeOrdersRepository(this.backend);
  final FakeBackend backend;

  void _throwIfQueued() {
    final e = backend.nextOrdersError;
    backend.nextOrdersError = null;
    if (e != null) throw e;
  }

  @override
  Future<OrderPage> listMine({int page = 1}) async {
    _throwIfQueued();
    const size = OrdersRepository.pageSize;
    final all = backend.orders;
    return OrderPage(
      orders: all.skip((page - 1) * size).take(size).toList(),
      page: page,
      totalPages: (all.length / size).ceil(),
    );
  }

  @override
  Future<Order> getMine(String id) async {
    _throwIfQueued();
    return backend.orders.firstWhere(
      (o) => o.id == id,
      orElse: () => throw const ApiException(
        status: 404,
        code: 'NOT_FOUND',
        title: 'Order not found',
      ),
    );
  }

  @override
  Future<Order> cancel(String id, {String? reason}) async {
    backend.cancelRequests.add((id: id, reason: reason));
    _throwIfQueued();
    final i = backend.orders.indexWhere((o) => o.id == id);
    final o = backend.orders[i];
    if (!o.canCancel) {
      throw const ApiException(
        status: 409,
        code: 'ORDER_INVALID_TRANSITION',
        title: 'This status change is not allowed',
      );
    }
    final text = reason?.trim();
    final why = text == null || text.isEmpty ? null : text;
    final cancelled = sampleOrder(
      id: o.id,
      number: o.orderNumber,
      status: OrderStatus.cancelled,
      cancellationReason: why,
      history: [
        ...o.history,
        StatusChange(
          from: o.status,
          to: OrderStatus.cancelled,
          changedAt: DateTime.utc(2026, 12, 4, 10),
          reason: why,
        ),
      ],
    );
    backend.orders[i] = cancelled;
    return cancelled;
  }

  @override
  Future<Rating> rate(String id, {required int stars, String? comment}) async {
    backend.rateRequests.add((id: id, stars: stars, comment: comment));
    _throwIfQueued();
    final i = backend.orders.indexWhere((o) => o.id == id);
    final o = backend.orders[i];
    if (o.rating != null) {
      throw const ApiException(
        status: 409,
        code: 'ORDER_ALREADY_RATED',
        title: 'This order is already rated',
      );
    }
    final text = comment?.trim();
    final rating = Rating(
      stars: stars,
      comment: text == null || text.isEmpty ? null : text,
      createdAt: DateTime.utc(2026, 12, 4, 10),
    );
    backend.orders[i] = sampleOrder(
      id: o.id,
      number: o.orderNumber,
      status: o.status,
      team: o.team,
      rating: rating,
      history: o.history,
    );
    return rating;
  }
}

/// A water tank order in Abha, tomorrow 10:00; [history] defaults to the steps up to [status].
Order sampleOrder({
  required String id,
  required String number,
  OrderStatus status = OrderStatus.newOrder,
  String? cancellationReason,
  OrderTeam? team,
  Rating? rating,
  List<StatusChange>? history,
}) {
  final created = DateTime.utc(2026, 12, 4, 6, 15); // 09:15 in Riyadh
  final reached = trackerSteps.take(trackerSteps.indexOf(status) + 1);
  return Order(
    id: id,
    orderNumber: number,
    status: status,
    serviceName: const LocalizedText(
      ar: 'تنظيف الخزانات',
      en: 'Water tank cleaning',
    ),
    optionLabel: const LocalizedText(ar: 'خزان علوي', en: 'Rooftop tank'),
    icon: 'water_drop',
    cityName: const LocalizedText(ar: 'أبها', en: 'Abha'),
    district: 'Al Mansak',
    scheduledDate: DateTime.utc(2026, 12, 5),
    timeSlot: '10:00',
    quotedPrice: const Money(20000),
    cancellationReason: cancellationReason,
    team: team,
    rating: rating,
    createdAt: created,
    history:
        history ??
        [
          for (final (i, s) in reached.indexed)
            StatusChange(
              from: i == 0 ? null : trackerSteps[i - 1],
              to: s,
              changedAt: created.add(Duration(minutes: 10 * i)),
            ),
        ],
  );
}

const _desc = LocalizedText(ar: 'وصف', en: 'Description');

/// Three services, one per category, as the API would send them.
const sampleServices = [
  CatalogService(
    id: 's-tank',
    category: ServiceCategory.cleaning,
    slug: 'water-tank-cleaning',
    name: LocalizedText(ar: 'تنظيف وتعقيم الخزانات', en: 'Water tank cleaning'),
    description: LocalizedText(
      ar: 'تفريغ الخزان وتنظيفه وتعقيمه',
      en: 'Draining, cleaning and sterilizing the tank',
    ),
    icon: 'water_drop',
    startingPrice: Money(20000),
    options: [
      ServiceOption(
        id: 'o-roof',
        label: LocalizedText(ar: 'خزان علوي', en: 'Rooftop tank'),
        price: Money(20000),
      ),
      ServiceOption(
        id: 'o-ground',
        label: LocalizedText(ar: 'خزان أرضي', en: 'Underground tank'),
        price: Money(35050),
      ),
    ],
  ),
  CatalogService(
    id: 's-roach',
    category: ServiceCategory.pestControl,
    slug: 'cockroach-control',
    name: LocalizedText(ar: 'مكافحة الصراصير', en: 'Cockroach control'),
    description: _desc,
    icon: 'pest_control',
    startingPrice: Money(20000),
    options: [
      ServiceOption(
        id: 'o-apt',
        label: LocalizedText(ar: 'شقة', en: 'Apartment'),
        price: Money(20000),
      ),
    ],
  ),
  CatalogService(
    id: 's-pigeon',
    category: ServiceCategory.pigeonControl,
    slug: 'pigeon-control',
    name: LocalizedText(
      ar: 'تركيب طارد الحمام',
      en: 'Pigeon-repellent installation',
    ),
    description: _desc,
    icon: 'roofing',
    options: [
      ServiceOption(
        id: 'o-nets',
        label: LocalizedText(ar: 'شبك', en: 'Nets'),
      ),
    ],
  ),
];

List<Override> fakeOverrides(FakeBackend backend) => [
  tokenStorageProvider.overrideWithValue(InMemoryTokenStorage()),
  authRepositoryProvider.overrideWithValue(FakeAuthRepository(backend)),
  profileRepositoryProvider.overrideWithValue(FakeProfileRepository(backend)),
  catalogRepositoryProvider.overrideWithValue(FakeCatalogRepository(backend)),
  bookingRepositoryProvider.overrideWithValue(FakeBookingRepository(backend)),
  ordersRepositoryProvider.overrideWithValue(FakeOrdersRepository(backend)),
  devicesRepositoryProvider.overrideWithValue(FakeDevicesRepository(backend)),
  pushPlatformProvider.overrideWithValue(backend.push),
  mapPickerProvider.overrideWithValue(backend.map),
  phoneDialerProvider.overrideWithValue(backend.dialer),
  welcomeStorageProvider.overrideWithValue(backend.welcome),
];

class FakeDevicesRepository implements DevicesRepository {
  FakeDevicesRepository(this.backend);
  final FakeBackend backend;

  @override
  String? lastRegistered;

  @override
  Future<void> register(String token) async {
    backend.registeredDevices.add(token);
    lastRegistered = token;
  }
}

/// The phone's push service: tests decide the answers and send taps and messages.
class FakePushPlatform implements PushPlatform {
  bool granted = true;
  String? token = 'apns-token-1';
  int permissionRequests = 0;

  /// The tap that "launched the app".
  PushData? launchTap;

  final _tokens = StreamController<String>.broadcast();
  final _messages = StreamController<PushData>.broadcast();
  final _taps = StreamController<PushData>.broadcast();

  void rotateToken(String value) {
    token = value;
    _tokens.add(value);
  }

  void message(PushData data) => _messages.add(data);
  void tap(PushData data) => _taps.add(data);

  @override
  Future<PushData?> ready() async => launchTap;

  @override
  Future<bool> requestPermission() async {
    permissionRequests++;
    return granted;
  }

  @override
  Future<String?> getToken() async => granted ? token : null;

  @override
  Stream<String> get tokens => _tokens.stream;

  @override
  Stream<PushData> get messages => _messages.stream;

  @override
  Stream<PushData> get taps => _taps.stream;
}

/// Remembers the numbers it was asked to call.
class FakePhoneDialer implements PhoneDialer {
  bool works = true;
  final called = <String>[];

  @override
  Future<bool> dial(String e164) async {
    called.add(e164);
    return works;
  }
}

/// The phone's map: tests "move" it with [place] and decide the phone's location.
class FakeMapPicker implements MapPicker, MapHandle {
  @override
  bool available = true;

  /// Where the last map opened, and what is under its pin now.
  GeoPoint? openedAt;
  GeoPoint? place;

  GeoPoint here = const GeoPoint(18.23, 42.51);
  LocationProblem? problem;
  int locationRequests = 0;

  @override
  Widget map({
    required GeoPoint start,
    required double meters,
    required ValueChanged<MapHandle> onReady,
  }) => _FakeMap(() {
    openedAt = place = start;
    onReady(this);
  });

  @override
  Future<GeoPoint> center() async => place!;

  @override
  Future<void> moveTo(GeoPoint point) async => place = point;

  @override
  Future<GeoPoint> currentLocation() async {
    locationRequests++;
    if (problem case final p?) throw p;
    return here;
  }

  @override
  Future<Uint8List?> preview(GeoPoint point, Size size) async => null;
}

class _FakeMap extends StatefulWidget {
  const _FakeMap(this.onCreated);
  final VoidCallback onCreated;

  @override
  State<_FakeMap> createState() => _FakeMapState();
}

class _FakeMapState extends State<_FakeMap> {
  @override
  void initState() {
    super.initState();
    // Like the real one: ready only after the first frame.
    WidgetsBinding.instance.addPostFrameCallback((_) => widget.onCreated());
  }

  @override
  Widget build(BuildContext context) => const SizedBox.expand();
}

class FakeWelcomeStorage implements WelcomeStorage {
  FakeWelcomeStorage({required this.seen});
  bool seen;
  bool broken = false;

  @override
  Future<bool> read() async => broken ? throw StateError('no storage') : seen;

  @override
  Future<void> markSeen() async =>
      broken ? throw StateError('no storage') : seen = true;
}
