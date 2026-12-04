import { ORDER_STATUSES, SERVICE_CATEGORIES, type OrderStatus, type ServiceCategory } from "./types";

/** The orders page's filters, as kept in its URL (US-13). Every field is optional. */
export interface OrderFilters {
  status?: OrderStatus;
  category?: ServiceCategory;
  cityId?: string;
  teamId?: string;
  dateFrom?: string;
  dateTo?: string;
  q?: string;
  page?: number;
}

type SearchParams = Record<string, string | string[] | undefined>;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.trim() || undefined;

function isRealDate(s: string | undefined): s is string {
  if (!s || !DATE.test(s)) return false;
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(s);
}

/**
 * Reads the filters from the URL. Values the API would refuse are dropped, not passed on:
 * a hand-edited or old link still shows a page instead of an error.
 */
export function parseFilters(params: SearchParams): OrderFilters {
  const status = first(params.status)?.toUpperCase();
  const category = first(params.category)?.toUpperCase();
  const cityId = first(params.cityId);
  const teamId = first(params.teamId);
  const dateFrom = first(params.dateFrom);
  let dateTo = first(params.dateTo);
  const q = first(params.q)?.slice(0, 50);
  const page = Number(first(params.page));

  const from = isRealDate(dateFrom) ? dateFrom : undefined;
  if (!isRealDate(dateTo) || (from && dateTo < from)) dateTo = undefined;

  return {
    ...(ORDER_STATUSES.includes(status as OrderStatus) && { status: status as OrderStatus }),
    ...(SERVICE_CATEGORIES.includes(category as ServiceCategory) && { category: category as ServiceCategory }),
    ...(cityId && UUID.test(cityId) && { cityId }),
    ...(teamId && UUID.test(teamId) && { teamId }),
    ...(from && { dateFrom: from }),
    ...(dateTo && { dateTo }),
    ...(q && { q }),
    ...(Number.isInteger(page) && page > 1 && { page }),
  };
}

/** `?status=NEW&page=2`, in a stable order, without empty values (or "" when there are none). */
export function toQueryString(filters: OrderFilters): string {
  const keys = ["status", "category", "cityId", "teamId", "dateFrom", "dateTo", "q", "page"] as const;
  const qs = new URLSearchParams();
  for (const k of keys) {
    const v = filters[k];
    if (v !== undefined && v !== "" && !(k === "page" && v === 1)) qs.set(k, String(v));
  }
  const s = qs.toString();
  return s ? `?${s}` : "";
}

/** A link to the orders page with these filters, changed by `patch`. Any change but the page goes back to page 1. */
export function ordersHref(filters: OrderFilters, patch: Partial<OrderFilters> = {}): string {
  const next = { ...filters, ...patch };
  if (!("page" in patch)) delete next.page;
  return `/orders${toQueryString(next)}`;
}

export const hasFilters = (f: OrderFilters) =>
  Boolean(f.status || f.category || f.cityId || f.teamId || f.dateFrom || f.dateTo || f.q);

/** Page numbers to show around the current one, with `null` for a gap: 1 … 4 5 [6] 7 8 … 20. */
export function pageWindow(current: number, total: number, around = 2): (number | null)[] {
  const pages: (number | null)[] = [];
  for (let p = 1; p <= total; p++) {
    if (p === 1 || p === total || Math.abs(p - current) <= around) pages.push(p);
    else if (pages.at(-1) !== null) pages.push(null);
  }
  return pages;
}

/**
 * The clean URL for these params, or null when they already are clean. A submitted form sends
 * every field, even empty ones (`?q=&status=NEW&cityId=`); this turns that into `?status=NEW`.
 */
export function canonicalOrdersHref(params: SearchParams): string | null {
  const canonical = toQueryString(parseFilters(params));
  const raw = Object.entries(params).flatMap(([k, v]) => (Array.isArray(v) ? v : [v ?? ""]).map((x) => `${k}=${x}`));
  const clean = [...new URLSearchParams(canonical)].map(([k, v]) => `${k}=${v}`);
  const same = raw.length === clean.length && [...raw].sort().join("&") === [...clean].sort().join("&");
  return same ? null : `/orders${canonical}`;
}
