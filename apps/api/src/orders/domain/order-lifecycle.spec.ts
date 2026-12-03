import { OrderStatus } from '../../generated/prisma/enums';
import { allowedTransitions, canTransition } from './order-lifecycle';

const ALL = Object.values(OrderStatus);

/** PRD §6.3, written out pair by pair so a change to the rules shows up here. */
const ADMIN_ALLOWED = new Set([
  'NEW>CONFIRMED',
  'NEW>CANCELLED',
  'CONFIRMED>ON_THE_WAY',
  'CONFIRMED>CANCELLED',
  'ON_THE_WAY>IN_PROGRESS',
  'IN_PROGRESS>COMPLETED',
]);
const CUSTOMER_ALLOWED = new Set(['NEW>CANCELLED']);

describe('order lifecycle', () => {
  const pairs = ALL.flatMap((from) => ALL.map((to) => [from, to] as const));

  it.each(pairs)('admin %s → %s', (from, to) => {
    expect(canTransition(from, to, 'ADMIN')).toBe(
      ADMIN_ALLOWED.has(`${from}>${to}`),
    );
  });

  it.each(pairs)('customer %s → %s (BR-05)', (from, to) => {
    expect(canTransition(from, to, 'CUSTOMER')).toBe(
      CUSTOMER_ALLOWED.has(`${from}>${to}`),
    );
  });

  it('lists the next states in lifecycle order', () => {
    expect(allowedTransitions('NEW', 'ADMIN')).toEqual([
      'CONFIRMED',
      'CANCELLED',
    ]);
    expect(allowedTransitions('NEW', 'CUSTOMER')).toEqual(['CANCELLED']);
    expect(allowedTransitions('COMPLETED', 'ADMIN')).toEqual([]);
  });

  it('returns a copy, so callers cannot change the rules', () => {
    allowedTransitions('NEW', 'ADMIN').push('COMPLETED');
    expect(canTransition('NEW', 'COMPLETED', 'ADMIN')).toBe(false);
  });
});
