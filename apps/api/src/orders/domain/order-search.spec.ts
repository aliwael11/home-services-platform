import { parseOrderSearch } from './order-search';

describe('parseOrderSearch', () => {
  it.each(['TM-1041', 'tm-1041', 'TM1041', ' TM-1041 '])(
    '%s is an order number',
    (q) => {
      expect(parseOrderSearch(q)).toEqual({
        kind: 'orderNumber',
        orderNumber: 1041n,
      });
    },
  );

  it.each(['0551234567', '+966551234567', '055 123 4567'])(
    '%s is a customer phone, stored as E.164',
    (q) => {
      expect(parseOrderSearch(q)).toEqual({
        kind: 'phone',
        phone: '+966551234567',
      });
    },
  );

  it('other digits may be an order number or part of a phone', () => {
    expect(parseOrderSearch('1041')).toEqual({
      kind: 'digits',
      digits: '1041',
      orderNumber: 1041n,
    });
    expect(parseOrderSearch('4567')).toMatchObject({ digits: '4567' });
  });

  it('reads the digits of Arabic and Persian keyboards', () => {
    expect(parseOrderSearch('TM-١٠٤١')).toEqual(parseOrderSearch('TM-1041'));
    expect(parseOrderSearch('٠٥٥١٢٣٤٥٦٧')).toEqual(
      parseOrderSearch('0551234567'),
    );
    expect(parseOrderSearch('٠١٢٣٤٥٦٧٨٩')).toMatchObject({
      digits: '0123456789',
    });
    expect(parseOrderSearch('۰۱۲۳۴۵۶۷۸۹')).toMatchObject({
      digits: '0123456789',
    });
  });

  it('too many digits cannot be an order number', () => {
    expect(parseOrderSearch('1234567890123456')).toMatchObject({
      kind: 'digits',
      orderNumber: null,
    });
  });

  it.each(['', 'ab', '12', 'Sara', 'TM-', '%_'])('%p matches nothing', (q) => {
    expect(parseOrderSearch(q)).toEqual({ kind: 'none' });
  });
});
