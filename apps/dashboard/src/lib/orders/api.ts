import "server-only";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { api, ApiError } from "@/lib/api";
import { ACCESS_COOKIE } from "@/lib/session";
import { toQueryString, type OrderFilters } from "./query";
import type { AdminOrder, AdminOrderDetail, City, Page } from "./types";

export const PAGE_SIZE = 20;

/** GET as the logged-in admin. A lost session goes to /session-expired; other errors reach error.tsx. */
async function adminGet<T>(path: string): Promise<T> {
  const accessToken = (await cookies()).get(ACCESS_COOKIE)?.value;
  if (!accessToken) redirect("/session-expired");
  try {
    return await api<T>(path, { accessToken });
  } catch (e) {
    if (e instanceof ApiError && (e.status === 401 || e.status === 403)) redirect("/session-expired");
    throw e;
  }
}

export function listOrders(filters: OrderFilters, pageSize = PAGE_SIZE): Promise<Page<AdminOrder>> {
  const qs = toQueryString(filters);
  return adminGet(`/admin/orders${qs || "?"}${qs ? "&" : ""}pageSize=${pageSize}`);
}

/** How many orders wait for a first look (the sidebar badge). */
export async function countNewOrders(): Promise<number> {
  return (await listOrders({ status: "NEW" }, 1)).meta.totalItems;
}

export async function getOrder(id: string): Promise<AdminOrderDetail> {
  try {
    return await adminGet<AdminOrderDetail>(`/admin/orders/${encodeURIComponent(id)}`);
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) notFound();
    throw e;
  }
}

export async function listCities(): Promise<City[]> {
  return (await api<{ data: City[] }>("/cities")).data;
}
