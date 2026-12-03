import 'package:altamayoz_app/core/network/api_exception.dart';
import 'package:altamayoz_app/core/providers.dart';
import 'package:altamayoz_app/core/storage/token_storage.dart';
import 'package:altamayoz_app/features/account/data/profile_repository.dart';
import 'package:altamayoz_app/features/auth/data/auth_repository.dart';
import 'package:altamayoz_app/features/auth/domain/app_user.dart';
import 'package:altamayoz_app/features/booking/data/booking_repository.dart';
import 'package:altamayoz_app/features/booking/domain/booking.dart';
import 'package:altamayoz_app/features/catalog/data/catalog_repository.dart';
import 'package:altamayoz_app/features/catalog/domain/catalog.dart';
import 'package:flutter_riverpod/misc.dart';

const testCode = '123456';

/// A tiny in-memory "server": one customer, one valid code.
class FakeBackend {
  FakeBackend({this.user, this.loggedIn = false, this.newUserLocale = 'ar'});

  final String newUserLocale;

  AppUser? user;
  bool loggedIn;
  final requestedOtps = <String>[];
  int logoutCalls = 0;
  ApiException? nextError;

  /// Thrown by the next catalog call (kept apart from [nextError], which auth calls use).
  ApiException? nextCatalogError;
  List<CatalogService> services = sampleServices;

  /// Booking: errors for the next `POST /orders` calls, in order.
  final bookingErrors = <ApiException>[];
  final orderRequests = <({Map<String, Object?> body, String key})>[];

  /// Slot times reported as unavailable, for any date.
  Set<String> fullSlots = {};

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
  Future<void> logout() async {
    backend.logoutCalls++;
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
    return PlacedOrder(
      id: 'order-1',
      orderNumber: 'TM-1001',
      serviceName: option.$1.name,
      optionLabel: option.$2.label,
      cityName: city.name,
      district: address['district']! as String,
      scheduledDate: DateTime.parse('${request['scheduledDate']}T00:00:00Z'),
      timeSlot: request['timeSlot']! as String,
      quotedPrice: option.$2.price,
    );
  }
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
];
