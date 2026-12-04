import "server-only";
import { adminApi } from "@/lib/admin-api";
import type { Stats } from "./types";

export function getStats(period: { dateFrom: string; dateTo: string }): Promise<Stats> {
  const qs = new URLSearchParams({ dateFrom: period.dateFrom, dateTo: period.dateTo });
  return adminApi(`/admin/stats?${qs}`);
}
