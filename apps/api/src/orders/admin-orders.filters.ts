import type { Prisma } from '../generated/prisma/client';
import { parseOrderSearch } from './domain/order-search';
import type {
  AdminOrdersQuery,
  AdminOrderSort,
} from './dto/admin-orders.query';
import { dateColumn } from './order.response';

/** Turns the US-13 filters into one Prisma `where`; all filters combine with AND. */
export function adminOrdersWhere(q: AdminOrdersQuery): Prisma.OrderWhereInput {
  const and: Prisma.OrderWhereInput[] = [];
  if (q.status) and.push({ status: q.status });
  if (q.cityId) and.push({ cityId: q.cityId });
  if (q.teamId) and.push({ teamId: q.teamId });
  if (q.category)
    and.push({ serviceOption: { service: { category: q.category } } });
  if (q.dateFrom || q.dateTo) {
    and.push({
      scheduledDate: {
        ...(q.dateFrom ? { gte: dateColumn(q.dateFrom) } : {}),
        ...(q.dateTo ? { lte: dateColumn(q.dateTo) } : {}),
      },
    });
  }
  if (q.q) and.push(searchWhere(q.q));
  return and.length ? { AND: and } : {};
}

function searchWhere(text: string): Prisma.OrderWhereInput {
  const s = parseOrderSearch(text);
  switch (s.kind) {
    case 'orderNumber':
      return { orderNumber: s.orderNumber };
    case 'phone':
      return { customer: { phone: s.phone } };
    case 'digits':
      return {
        OR: [
          ...(s.orderNumber === null ? [] : [{ orderNumber: s.orderNumber }]),
          // Digits only, so no LIKE wildcards can sneak in.
          { customer: { phone: { contains: s.digits } } },
        ],
      };
    case 'none':
      return { id: { in: [] } };
  }
}

/** The requested sort, then the order number so pages are stable. */
export function adminOrdersOrderBy(
  sort: AdminOrderSort,
): Prisma.OrderOrderByWithRelationInput[] {
  const dir = sort.startsWith('-') ? 'desc' : 'asc';
  return sort.endsWith('scheduledDate')
    ? [{ scheduledDate: dir }, { timeSlot: dir }, { orderNumber: dir }]
    : [{ createdAt: dir }, { orderNumber: dir }];
}
