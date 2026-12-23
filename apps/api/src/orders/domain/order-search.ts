import { toLatinDigits } from '../../common/digits';
import { SAUDI_MOBILE_PATTERN, toE164 } from '../../common/phone';

/**
 * What an admin typed in the orders search box (US-13): an order number or a phone.
 * - `TM-1041`, `tm1041` → that order number
 * - a full Saudi mobile (`0551234567`, `+966551234567`) → that customer
 * - other digits (3+) → order number equal to it, or a phone containing it
 * - anything else matches nothing
 * Arabic and Persian digits count as 0-9.
 */
export type OrderSearch =
  | { kind: 'orderNumber'; orderNumber: bigint }
  | { kind: 'phone'; phone: string }
  | { kind: 'digits'; digits: string; orderNumber: bigint | null }
  | { kind: 'none' };

/** Order numbers are a BIGINT sequence; longer digit strings cannot be one. */
const MAX_ORDER_NUMBER_DIGITS = 15;

export function parseOrderSearch(raw: string): OrderSearch {
  const q = toLatinDigits(raw).trim().replace(/\s+/g, '');
  const tm = /^tm-?(\d{1,15})$/i.exec(q);
  if (tm) return { kind: 'orderNumber', orderNumber: BigInt(tm[1]) };
  if (SAUDI_MOBILE_PATTERN.test(q)) return { kind: 'phone', phone: toE164(q) };
  const digits = q.replace(/^\+/, '');
  if (/^\d{3,}$/.test(digits)) {
    return {
      kind: 'digits',
      digits,
      orderNumber:
        digits.length <= MAX_ORDER_NUMBER_DIGITS ? BigInt(digits) : null,
    };
  }
  return { kind: 'none' };
}
