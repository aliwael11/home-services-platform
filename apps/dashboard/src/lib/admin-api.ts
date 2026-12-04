import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { api, ApiError } from "./api";
import { ACCESS_COOKIE } from "./session";

/**
 * Calls the API as the logged-in admin. A lost session goes to /session-expired;
 * other errors are thrown as [ApiError] for the page or action to handle.
 */
export async function adminApi<T>(path: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
  const accessToken = (await cookies()).get(ACCESS_COOKIE)?.value;
  if (!accessToken) redirect("/session-expired");
  try {
    return await api<T>(path, { ...init, accessToken });
  } catch (e) {
    if (e instanceof ApiError && (e.status === 401 || e.status === 403)) redirect("/session-expired");
    throw e;
  }
}
