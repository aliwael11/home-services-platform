import "server-only";
import { notFound } from "next/navigation";
import { adminApi } from "@/lib/admin-api";
import { api, ApiError } from "@/lib/api";
import { toQueryString, type OrderFilters } from "./query";
import type { AdminOrder, AdminOrderDetail, City, OrdersSummary, Page } from "./types";

export const PAGE_SIZE = 20;

export function listOrders(filters: OrderFilters, pageSize = PAGE_SIZE): Promise<Page<AdminOrder>> {
  const qs = toQueryString(filters);
  return adminApi(`/admin/orders${qs || "?"}${qs ? "&" : ""}pageSize=${pageSize}`);
}

/** US-26: the numbers above the orders table. */
export const getOrdersSummary = (): Promise<OrdersSummary> => adminApi("/admin/orders/summary");

/** How many orders wait for a first look (the sidebar badge). */
export async function countNewOrders(): Promise<number> {
  return (await listOrders({ status: "NEW" }, 1)).meta.totalItems;
}

export async function getOrder(id: string): Promise<AdminOrderDetail> {
  try {
    return await adminApi<AdminOrderDetail>(`/admin/orders/${encodeURIComponent(id)}`);
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) notFound();
    throw e;
  }
}

export async function listCities(): Promise<City[]> {
  return (await api<{ data: City[] }>("/cities")).data;
}

/** US-14: give the order to a team (NEW → CONFIRMED, or change team while CONFIRMED). */
export function assignTeam(orderId: string, teamId: string, version: number): Promise<AdminOrderDetail> {
  return adminApi(`/admin/orders/${encodeURIComponent(orderId)}/assign`, {
    method: "POST",
    body: { teamId, version },
  });
}

/** US-15: move the order one step (the API checks the lifecycle and BR-07). */
export function changeStatus(
  orderId: string,
  body: { status: string; version: number; reason?: string },
): Promise<AdminOrderDetail> {
  return adminApi(`/admin/orders/${encodeURIComponent(orderId)}/status`, {
    method: "POST",
    body,
  });
}

/** US-15 / BR-07: set the final price in halalas. */
export function setFinalPrice(orderId: string, amount: number, version: number): Promise<AdminOrderDetail> {
  return adminApi(`/admin/orders/${encodeURIComponent(orderId)}/price`, {
    method: "PATCH",
    body: { amount, version },
  });
}
