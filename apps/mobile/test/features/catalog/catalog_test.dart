import 'package:altamayoz_app/features/catalog/domain/catalog.dart';
import 'package:flutter_test/flutter_test.dart';

import '../../helpers/fakes.dart';

void main() {
  group('CatalogService.fromJson', () {
    test(
      'reads the OpenAPI shape, with null meaning priced after inspection',
      () {
        final s = CatalogService.fromJson({
          'id': 'svc',
          'category': 'PIGEON_CONTROL',
          'slug': 'pigeon-control',
          'name': {'ar': 'طارد الحمام', 'en': 'Pigeon control'},
          'description': {'ar': 'وصف', 'en': 'Description'},
          'icon': null,
          'startingPrice': null,
          'options': [
            {
              'id': 'o1',
              'label': {'ar': 'شبك', 'en': 'Nets'},
              'price': null,
              'sortOrder': 10,
            },
            {
              'id': 'o2',
              'label': {'ar': 'أشواك', 'en': 'Spikes'},
              'price': {'amount': 15000, 'currency': 'SAR'},
              'sortOrder': 20,
            },
          ],
        });
        expect(s.category, ServiceCategory.pigeonControl);
        expect(s.name.of('ar'), 'طارد الحمام');
        expect(s.name.of('en'), 'Pigeon control');
        expect(s.icon, isNull);
        expect(s.startingPrice, isNull);
        expect(s.options.first.price, isNull);
        expect(s.options.last.price, const Money(15000));
      },
    );
  });

  test('Money shows whole riyals without decimals', () {
    expect(const Money(15000).riyals, '150');
    expect(const Money(35050).riyals, '350.50');
    expect(const Money(5).riyals, '0.05');
  });

  test('hasPriceRange: only when the options cost different amounts', () {
    expect(sampleServices[0].hasPriceRange, isTrue);
    expect(sampleServices[1].hasPriceRange, isFalse);
    expect(sampleServices[2].hasPriceRange, isFalse);
  });

  group('filterServices', () {
    List<String> slugs(List<CatalogService> l) => [for (final s in l) s.slug];

    test('no filter returns everything', () {
      expect(filterServices(sampleServices), hasLength(3));
    });

    test('by category', () {
      expect(
        slugs(
          filterServices(sampleServices, category: ServiceCategory.pestControl),
        ),
        ['cockroach-control'],
      );
    });

    test('by Arabic or English name, ignoring case and spaces around', () {
      expect(slugs(filterServices(sampleServices, query: 'الخزانات')), [
        'water-tank-cleaning',
      ]);
      expect(slugs(filterServices(sampleServices, query: '  TANK ')), [
        'water-tank-cleaning',
      ]);
    });

    test('category and search together', () {
      expect(
        filterServices(
          sampleServices,
          category: ServiceCategory.cleaning,
          query: 'pigeon',
        ),
        isEmpty,
      );
    });
  });
}
