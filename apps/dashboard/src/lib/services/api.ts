import "server-only";
import { adminApi } from "@/lib/admin-api";
import type { AdminService, OptionInput, ServiceInput, ServiceOption } from "./types";

const path = (id: string) => `/admin/services/${encodeURIComponent(id)}`;

export async function listServices(): Promise<AdminService[]> {
  return (await adminApi<{ data: AdminService[] }>("/admin/services")).data;
}

export function createService(input: ServiceInput & { options: OptionInput[] }): Promise<AdminService> {
  return adminApi("/admin/services", { method: "POST", body: input });
}

export function updateService(
  id: string,
  changes: Partial<ServiceInput> & { isVisible?: boolean },
): Promise<AdminService> {
  return adminApi(path(id), { method: "PATCH", body: changes });
}

export function deleteService(id: string): Promise<void> {
  return adminApi(path(id), { method: "DELETE" });
}

export function addOption(serviceId: string, input: OptionInput): Promise<ServiceOption> {
  return adminApi(`${path(serviceId)}/options`, { method: "POST", body: input });
}

export function updateOption(serviceId: string, id: string, changes: Partial<OptionInput>): Promise<ServiceOption> {
  return adminApi(`${path(serviceId)}/options/${encodeURIComponent(id)}`, { method: "PATCH", body: changes });
}

export function deleteOption(serviceId: string, id: string): Promise<void> {
  return adminApi(`${path(serviceId)}/options/${encodeURIComponent(id)}`, { method: "DELETE" });
}
