/// My orders (US-09, US-10, US-11, US-21). No Flutter imports.
library;

import '../../catalog/domain/catalog.dart';

/// PRD §6.3. [api] is the value the API sends.
enum OrderStatus {
  newOrder('NEW'),
  confirmed('CONFIRMED'),
  onTheWay('ON_THE_WAY'),
  inProgress('IN_PROGRESS'),
  completed('COMPLETED'),
  cancelled('CANCELLED');

  const OrderStatus(this.api);
  final String api;

  static OrderStatus fromApi(String value) =>
      values.firstWhere((s) => s.api == value);

  /// Still going: shown under "Current"; completed and cancelled go to "Past".
  bool get isActive => this != completed && this != cancelled;
}

/// The happy path the tracker draws, in order (US-10).
const trackerSteps = [
  OrderStatus.newOrder,
  OrderStatus.confirmed,
  OrderStatus.onTheWay,
  OrderStatus.inProgress,
  OrderStatus.completed,
];

class StatusChange {
  const StatusChange({
    required this.from,
    required this.to,
    required this.changedAt,
    this.reason,
  });

  final OrderStatus? from;
  final OrderStatus to;
  final DateTime changedAt;
  final String? reason;

  factory StatusChange.fromJson(Map<String, dynamic> json) => StatusChange(
    from: json['fromStatus'] == null
        ? null
        : OrderStatus.fromApi(json['fromStatus'] as String),
    to: OrderStatus.fromApi(json['toStatus'] as String),
    changedAt: DateTime.parse(json['changedAt'] as String),
    reason: json['reason'] as String?,
  );
}

/// The customer's rating of a completed order (US-21).
class Rating {
  const Rating({required this.stars, required this.createdAt, this.comment});

  /// 1 to 5.
  final int stars;
  final String? comment;
  final DateTime createdAt;

  static const maxComment = 1000;

  factory Rating.fromJson(Map<String, dynamic> json) => Rating(
    stars: json['stars'] as int,
    comment: json['comment'] as String?,
    createdAt: DateTime.parse(json['createdAt'] as String),
  );
}

/// The team doing the job (US-14, US-29).
class OrderTeam {
  const OrderTeam({
    required this.name,
    this.phone,
    this.averageRating,
    this.ratingCount = 0,
  });

  final String name;

  /// Work number (E.164). The API gives it only while the job is active.
  final String? phone;

  /// One decimal; null until the first rating.
  final double? averageRating;
  final int ratingCount;

  /// The list has the name only; `GET /orders/{id}` has the rest.
  factory OrderTeam.fromJson(Map<String, dynamic> json) => OrderTeam(
    name: json['name'] as String,
    phone: json['phone'] as String?,
    averageRating: (json['averageRating'] as num?)?.toDouble(),
    ratingCount: json['ratingCount'] as int? ?? 0,
  );
}

class Order {
  const Order({
    required this.id,
    required this.orderNumber,
    required this.status,
    required this.serviceName,
    required this.optionLabel,
    required this.cityName,
    required this.district,
    required this.scheduledDate,
    required this.timeSlot,
    required this.createdAt,
    this.icon,
    this.addressDetails,
    this.quotedPrice,
    this.finalPrice,
    this.notes,
    this.cancellationReason,
    this.team,
    this.rating,
    this.history = const [],
  });

  final String id;
  final String orderNumber;
  final OrderStatus status;
  final LocalizedText serviceName;
  final LocalizedText optionLabel;
  final String? icon;
  final LocalizedText cityName;
  final String district;
  final String? addressDetails;

  /// Calendar date in Riyadh, as a UTC date-only value.
  final DateTime scheduledDate;

  /// `HH:MM`, Riyadh time.
  final String timeSlot;
  final Money? quotedPrice;
  final Money? finalPrice;
  final String? notes;
  final String? cancellationReason;

  /// Null until an admin assigns one (US-14).
  final OrderTeam? team;

  /// Null until the customer rates the completed order (US-21).
  final Rating? rating;
  final DateTime createdAt;

  /// Oldest first. Empty in the list; filled by `GET /orders/{id}`.
  final List<StatusChange> history;

  /// BR-05: customers can cancel only while the order is new.
  bool get canCancel => status == OrderStatus.newOrder;

  /// US-21: once, after the order is completed.
  bool get canRate => status == OrderStatus.completed && rating == null;

  /// The final price once set (BR-07), otherwise the quoted one; null = after inspection.
  Money? get price => finalPrice ?? quotedPrice;

  /// When the order reached [status], from the timeline; null if it never did.
  DateTime? reachedAt(OrderStatus status) {
    for (final h in history.reversed) {
      if (h.to == status) return h.changedAt;
    }
    return null;
  }

  factory Order.fromJson(Map<String, dynamic> json) {
    final service = json['service'] as Map<String, dynamic>;
    final city = json['city'] as Map<String, dynamic>;
    return Order(
      id: json['id'] as String,
      orderNumber: json['orderNumber'] as String,
      status: OrderStatus.fromApi(json['status'] as String),
      serviceName: LocalizedText.fromJson(
        service['serviceName'] as Map<String, dynamic>,
      ),
      optionLabel: LocalizedText.fromJson(
        service['optionLabel'] as Map<String, dynamic>,
      ),
      icon: service['icon'] as String?,
      cityName: LocalizedText.fromJson(city['name'] as Map<String, dynamic>),
      district: json['district'] as String,
      addressDetails: json['addressDetails'] as String?,
      scheduledDate: DateTime.parse('${json['scheduledDate']}T00:00:00Z'),
      timeSlot: json['timeSlot'] as String,
      quotedPrice: Money.fromJson(json['quotedPrice']),
      finalPrice: Money.fromJson(json['finalPrice']),
      notes: json['notes'] as String?,
      cancellationReason: json['cancellationReason'] as String?,
      team: json['team'] == null
          ? null
          : OrderTeam.fromJson(json['team'] as Map<String, dynamic>),
      rating: json['rating'] == null
          ? null
          : Rating.fromJson(json['rating'] as Map<String, dynamic>),
      createdAt: DateTime.parse(json['createdAt'] as String),
      history: [
        for (final h in (json['history'] as List<dynamic>?) ?? const [])
          StatusChange.fromJson(h as Map<String, dynamic>),
      ],
    );
  }
}

/// One page of `GET /orders`.
class OrderPage {
  const OrderPage({
    required this.orders,
    required this.page,
    required this.totalPages,
  });

  final List<Order> orders;
  final int page;
  final int totalPages;

  bool get hasMore => page < totalPages;

  factory OrderPage.fromJson(Map<String, dynamic> json) {
    final meta = json['meta'] as Map<String, dynamic>;
    return OrderPage(
      orders: [
        for (final o in json['data'] as List<dynamic>)
          Order.fromJson(o as Map<String, dynamic>),
      ],
      page: meta['page'] as int,
      totalPages: meta['totalPages'] as int,
    );
  }
}
