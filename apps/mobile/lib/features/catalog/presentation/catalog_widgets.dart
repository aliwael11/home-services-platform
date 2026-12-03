import 'package:material_ui/material_ui.dart';

import '../../../core/theme/app_colors.dart';
import '../../../l10n/gen/app_localizations.dart';
import '../domain/catalog.dart';

/// The API sends Material icon names; unknown names get a generic icon.
const _icons = <String, IconData>{
  'house': Icons.house_outlined,
  'apartment': Icons.apartment,
  'weekend': Icons.weekend_outlined,
  'texture': Icons.texture,
  'water_drop': Icons.water_drop_outlined,
  'construction': Icons.construction,
  'pest_control': Icons.pest_control,
  'bug_report': Icons.bug_report_outlined,
  'bed': Icons.bed_outlined,
  'pest_control_rodent': Icons.pest_control_rodent_outlined,
  'flutter_dash': Icons.flutter_dash,
  'shield': Icons.shield_outlined,
  'roofing': Icons.roofing,
};

class ServiceIcon extends StatelessWidget {
  const ServiceIcon({super.key, this.name, this.size = 48});

  final String? name;
  final double size;

  @override
  Widget build(BuildContext context) => Container(
    width: size,
    height: size,
    decoration: BoxDecoration(
      color: AppColors.primarySoft,
      borderRadius: BorderRadius.circular(size / 4),
    ),
    child: Icon(
      _icons[name] ?? Icons.home_repair_service_outlined,
      color: AppColors.primary,
      size: size / 2,
    ),
  );
}

String categoryLabel(AppLocalizations l10n, ServiceCategory? c) => switch (c) {
  null => l10n.categoryAll,
  ServiceCategory.cleaning => l10n.categoryCleaning,
  ServiceCategory.pestControl => l10n.categoryPestControl,
  ServiceCategory.pigeonControl => l10n.categoryPigeonControl,
};

/// "150 ر.س" / "SAR 150", or "Priced after inspection" for `null`.
String priceLabel(AppLocalizations l10n, Money? price) =>
    price == null ? l10n.pricedAfterInspection : l10n.priceSar(price.riyals);

/// The price line on a service card: "From 450 SAR", "250 SAR" or "Priced after inspection".
String cardPriceLabel(AppLocalizations l10n, CatalogService s) {
  final price = priceLabel(l10n, s.startingPrice);
  return s.startingPrice != null && s.hasPriceRange
      ? l10n.priceFrom(price)
      : price;
}
