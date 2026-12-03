/// Catalog models (OpenAPI `Service`, `ServiceOption`, `City`). No Flutter imports.
library;

enum ServiceCategory {
  cleaning('CLEANING'),
  pestControl('PEST_CONTROL'),
  pigeonControl('PIGEON_CONTROL');

  const ServiceCategory(this.apiValue);
  final String apiValue;

  static ServiceCategory fromApi(String value) =>
      values.firstWhere((c) => c.apiValue == value);
}

/// Text in both app languages, as the API sends it.
class LocalizedText {
  const LocalizedText({required this.ar, required this.en});

  final String ar;
  final String en;

  String of(String languageCode) => languageCode == 'ar' ? ar : en;

  factory LocalizedText.fromJson(Map<String, dynamic> json) =>
      LocalizedText(ar: json['ar'] as String, en: json['en'] as String);
}

/// An amount in halalas (1 SAR = 100), VAT included (BR-08).
class Money {
  const Money(this.halalas);

  final int halalas;

  /// "150" or "149.50": whole riyals without decimals.
  String get riyals => halalas % 100 == 0
      ? '${halalas ~/ 100}'
      : (halalas / 100).toStringAsFixed(2);

  /// `null` in the API means "priced after inspection".
  static Money? fromJson(Object? json) => json == null
      ? null
      : Money((json as Map<String, dynamic>)['amount'] as int);

  @override
  bool operator ==(Object other) => other is Money && other.halalas == halalas;

  @override
  int get hashCode => halalas.hashCode;
}

class ServiceOption {
  const ServiceOption({required this.id, required this.label, this.price});

  final String id;
  final LocalizedText label;

  /// `null` = priced after inspection (BR-07).
  final Money? price;

  factory ServiceOption.fromJson(Map<String, dynamic> json) => ServiceOption(
    id: json['id'] as String,
    label: LocalizedText.fromJson(json['label'] as Map<String, dynamic>),
    price: Money.fromJson(json['price']),
  );
}

class CatalogService {
  const CatalogService({
    required this.id,
    required this.category,
    required this.slug,
    required this.name,
    required this.description,
    required this.options,
    this.icon,
    this.startingPrice,
  });

  final String id;
  final ServiceCategory category;
  final String slug;
  final LocalizedText name;
  final LocalizedText description;
  final String? icon;

  /// Lowest fixed option price; `null` when every option is priced after inspection.
  final Money? startingPrice;
  final List<ServiceOption> options;

  /// Options have different prices, so the card says "From X" instead of "X".
  bool get hasPriceRange =>
      options.map((o) => o.price?.halalas).toSet().length > 1;

  factory CatalogService.fromJson(Map<String, dynamic> json) => CatalogService(
    id: json['id'] as String,
    category: ServiceCategory.fromApi(json['category'] as String),
    slug: json['slug'] as String,
    name: LocalizedText.fromJson(json['name'] as Map<String, dynamic>),
    description: LocalizedText.fromJson(
      json['description'] as Map<String, dynamic>,
    ),
    icon: json['icon'] as String?,
    startingPrice: Money.fromJson(json['startingPrice']),
    options: [
      for (final o in json['options'] as List<dynamic>)
        ServiceOption.fromJson(o as Map<String, dynamic>),
    ],
  );
}

/// US-04: filter by category (null = all) and by name in either language.
/// The catalog is small (PRD §5.1), so the app loads it once and filters locally:
/// results update on every key press, with no request per letter.
List<CatalogService> filterServices(
  List<CatalogService> services, {
  ServiceCategory? category,
  String query = '',
}) {
  final q = query.trim().toLowerCase();
  return [
    for (final s in services)
      if ((category == null || s.category == category) &&
          (q.isEmpty ||
              s.name.ar.toLowerCase().contains(q) ||
              s.name.en.toLowerCase().contains(q)))
        s,
  ];
}
