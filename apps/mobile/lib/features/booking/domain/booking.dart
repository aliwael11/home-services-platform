/// Booking models (US-06). No Flutter imports.
library;

import 'dart:math';

import '../../catalog/domain/catalog.dart';

class City {
  const City({required this.id, required this.name});

  final String id;
  final LocalizedText name;

  factory City.fromJson(Map<String, dynamic> json) => City(
    id: json['id'] as String,
    name: LocalizedText.fromJson(json['name'] as Map<String, dynamic>),
  );
}

class TimeSlot {
  const TimeSlot({required this.time, required this.available});

  /// `HH:MM`, Riyadh time.
  final String time;
  final bool available;

  factory TimeSlot.fromJson(Map<String, dynamic> json) => TimeSlot(
    time: json['time'] as String,
    available: json['available'] as bool,
  );
}

/// BR-01: today plus the next 14 days.
const bookingDaysAhead = 14;

/// Today in Asia/Riyadh as a date-only value. Riyadh is UTC+3 all year (no daylight
/// saving), so a fixed offset is exact. The API checks again and has the final word.
DateTime riyadhToday([DateTime? now]) {
  final r = (now ?? DateTime.now()).toUtc().add(const Duration(hours: 3));
  return DateTime.utc(r.year, r.month, r.day);
}

/// The 15 dates a customer can pick (BR-01).
List<DateTime> bookableDates([DateTime? now]) {
  final today = riyadhToday(now);
  return [
    for (var i = 0; i <= bookingDaysAhead; i++) today.add(Duration(days: i)),
  ];
}

/// `YYYY-MM-DD`, as the API expects.
String apiDate(DateTime d) =>
    '${d.year.toString().padLeft(4, '0')}-'
    '${d.month.toString().padLeft(2, '0')}-'
    '${d.day.toString().padLeft(2, '0')}';

/// A random (version 4) UUID for the `Idempotency-Key` header.
String newIdempotencyKey([Random? random]) {
  final r = random ?? Random.secure();
  final b = List<int>.generate(16, (_) => r.nextInt(256));
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  final h = b.map((x) => x.toRadixString(16).padLeft(2, '0')).join();
  return '${h.substring(0, 8)}-${h.substring(8, 12)}-${h.substring(12, 16)}-'
      '${h.substring(16, 20)}-${h.substring(20)}';
}

/// What the customer has chosen so far (M6), plus the key of the current attempt (M7).
class BookingDraft {
  const BookingDraft({
    required this.service,
    required this.option,
    this.city,
    this.district = '',
    this.details = '',
    this.date,
    this.time,
    this.notes = '',
    this.idempotencyKey,
  });

  final CatalogService service;
  final ServiceOption option;
  final City? city;
  final String district;
  final String details;
  final DateTime? date;
  final String? time;
  final String notes;

  /// One key per booking attempt: kept on retries, cleared when the booking changes.
  final String? idempotencyKey;

  static const _keep = Object();

  /// Any change to the booking drops the key, so the next confirm is a new attempt.
  BookingDraft copyWith({
    Object? city = _keep,
    String? district,
    String? details,
    Object? date = _keep,
    Object? time = _keep,
    String? notes,
  }) => BookingDraft(
    service: service,
    option: option,
    city: identical(city, _keep) ? this.city : city as City?,
    district: district ?? this.district,
    details: details ?? this.details,
    date: identical(date, _keep) ? this.date : date as DateTime?,
    time: identical(time, _keep) ? this.time : time as String?,
    notes: notes ?? this.notes,
  );

  BookingDraft withKey(String key) => BookingDraft(
    service: service,
    option: option,
    city: city,
    district: district,
    details: details,
    date: date,
    time: time,
    notes: notes,
    idempotencyKey: key,
  );

  /// OpenAPI `CreateOrderRequest`.
  Map<String, Object?> toRequest() => {
    'serviceOptionId': option.id,
    'address': {
      'cityId': city!.id,
      'district': district.trim(),
      if (details.trim().isNotEmpty) 'details': details.trim(),
    },
    'scheduledDate': apiDate(date!),
    'timeSlot': time,
    'paymentMethod': 'CASH',
    if (notes.trim().isNotEmpty) 'notes': notes.trim(),
  };
}

/// Which M6 fields are missing or wrong. Empty = ready for review.
enum DraftProblem { city, district, date, time }

Set<DraftProblem> validateDraft(BookingDraft d) => {
  if (d.city == null) DraftProblem.city,
  if (d.district.trim().length < 2 || d.district.trim().length > 100)
    DraftProblem.district,
  if (d.date == null) DraftProblem.date,
  if (d.time == null) DraftProblem.time,
};

/// The created order, as much as M8 shows (OpenAPI `Order`).
class PlacedOrder {
  const PlacedOrder({
    required this.id,
    required this.orderNumber,
    required this.serviceName,
    required this.optionLabel,
    required this.cityName,
    required this.district,
    required this.scheduledDate,
    required this.timeSlot,
    this.quotedPrice,
  });

  final String id;
  final String orderNumber;
  final LocalizedText serviceName;
  final LocalizedText optionLabel;
  final LocalizedText cityName;
  final String district;
  final DateTime scheduledDate;
  final String timeSlot;
  final Money? quotedPrice;

  factory PlacedOrder.fromJson(Map<String, dynamic> json) {
    final service = json['service'] as Map<String, dynamic>;
    final city = json['city'] as Map<String, dynamic>;
    return PlacedOrder(
      id: json['id'] as String,
      orderNumber: json['orderNumber'] as String,
      serviceName: LocalizedText.fromJson(
        service['serviceName'] as Map<String, dynamic>,
      ),
      optionLabel: LocalizedText.fromJson(
        service['optionLabel'] as Map<String, dynamic>,
      ),
      cityName: LocalizedText.fromJson(city['name'] as Map<String, dynamic>),
      district: json['district'] as String,
      scheduledDate: DateTime.parse('${json['scheduledDate']}T00:00:00Z'),
      timeSlot: json['timeSlot'] as String,
      quotedPrice: Money.fromJson(json['quotedPrice']),
    );
  }
}
