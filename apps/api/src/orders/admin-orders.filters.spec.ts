import { adminOrdersOrderBy, adminOrdersWhere } from './admin-orders.filters';
import type { AdminOrdersQuery } from './dto/admin-orders.query';

const query = (q: Partial<AdminOrdersQuery>): AdminOrdersQuery => ({
  page: 1,
  pageSize: 20,
  sort: '-createdAt',
  ...q,
});

describe('admin order filters', () => {
  it('no filters: everything', () => {
    expect(adminOrdersWhere(query({}))).toEqual({});
  });

  it('combines filters with AND; the date range is inclusive', () => {
    expect(
      adminOrdersWhere(
        query({
          status: 'NEW',
          category: 'PEST_CONTROL',
          cityId: 'c1',
          dateFrom: '2026-12-01',
          dateTo: '2026-12-31',
        }),
      ),
    ).toEqual({
      AND: [
        { status: 'NEW' },
        { cityId: 'c1' },
        { serviceOption: { service: { category: 'PEST_CONTROL' } } },
        {
          scheduledDate: {
            gte: new Date('2026-12-01T00:00:00Z'),
            lte: new Date('2026-12-31T00:00:00Z'),
          },
        },
      ],
    });
  });

  it('searches by order number, phone, or both for plain digits', () => {
    expect(adminOrdersWhere(query({ q: 'TM-1041' }))).toEqual({
      AND: [{ orderNumber: 1041n }],
    });
    expect(adminOrdersWhere(query({ q: '0551234567' }))).toEqual({
      AND: [{ customer: { phone: '+966551234567' } }],
    });
    expect(adminOrdersWhere(query({ q: '1041' }))).toEqual({
      AND: [
        {
          OR: [
            { orderNumber: 1041n },
            { customer: { phone: { contains: '1041' } } },
          ],
        },
      ],
    });
    expect(adminOrdersWhere(query({ q: 'Sara' }))).toEqual({
      AND: [{ id: { in: [] } }],
    });
  });

  it('sorts by the field asked, then by order number', () => {
    expect(adminOrdersOrderBy('-createdAt')).toEqual([
      { createdAt: 'desc' },
      { orderNumber: 'desc' },
    ]);
    expect(adminOrdersOrderBy('scheduledDate')).toEqual([
      { scheduledDate: 'asc' },
      { timeSlot: 'asc' },
      { orderNumber: 'asc' },
    ]);
  });
});
