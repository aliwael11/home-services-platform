import type { ServiceOption } from '../generated/prisma/client';
import { money, startingPrice, toServiceResponse } from './catalog.responses';

const option = (priceHalalas: number | null, sortOrder = 0): ServiceOption => ({
  id: `opt-${sortOrder}`,
  serviceId: 'svc',
  labelAr: 'خيار',
  labelEn: 'Option',
  priceHalalas,
  sortOrder,
  deletedAt: null,
});

describe('catalog responses', () => {
  it('money: halalas in SAR, null stays null (priced after inspection)', () => {
    expect(money(25000)).toEqual({ amount: 25000, currency: 'SAR' });
    expect(money(0)).toEqual({ amount: 0, currency: 'SAR' });
    expect(money(null)).toBeNull();
  });

  it('startingPrice is the lowest fixed price, ignoring inspection-priced options', () => {
    expect(startingPrice([option(35000), option(null), option(25000)])).toEqual(
      { amount: 25000, currency: 'SAR' },
    );
  });

  it('startingPrice is null when every option is priced after inspection, or there are none', () => {
    expect(startingPrice([option(null), option(null)])).toBeNull();
    expect(startingPrice([])).toBeNull();
  });

  it('maps a service to the OpenAPI shape', () => {
    const now = new Date();
    const res = toServiceResponse({
      id: 'svc',
      category: 'CLEANING',
      slug: 'water-tank-cleaning',
      nameAr: 'تنظيف الخزانات',
      nameEn: 'Water tank cleaning',
      descriptionAr: 'وصف',
      descriptionEn: 'Description',
      icon: 'water_drop',
      isVisible: true,
      sortOrder: 10,
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
      options: [option(20000, 10), option(null, 20)],
    });
    expect(res).toEqual({
      id: 'svc',
      category: 'CLEANING',
      slug: 'water-tank-cleaning',
      name: { ar: 'تنظيف الخزانات', en: 'Water tank cleaning' },
      description: { ar: 'وصف', en: 'Description' },
      icon: 'water_drop',
      startingPrice: { amount: 20000, currency: 'SAR' },
      options: [
        {
          id: 'opt-10',
          label: { ar: 'خيار', en: 'Option' },
          price: { amount: 20000, currency: 'SAR' },
          sortOrder: 10,
        },
        {
          id: 'opt-20',
          label: { ar: 'خيار', en: 'Option' },
          price: null,
          sortOrder: 20,
        },
      ],
    });
    // Internal fields never leak to customers.
    expect(res).not.toHaveProperty('isVisible');
    expect(res).not.toHaveProperty('deletedAt');
  });
});
