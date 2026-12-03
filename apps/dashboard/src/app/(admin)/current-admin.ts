import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { api, ApiError, type AdminUser } from "@/lib/api";
import { ACCESS_COOKIE } from "@/lib/session";

/** The logged-in admin, loaded once per request. The middleware already refreshed the token. */
export const currentAdmin = cache(async (): Promise<AdminUser> => {
  const accessToken = (await cookies()).get(ACCESS_COOKIE)?.value;
  if (!accessToken) redirect("/session-expired");
  try {
    const user = await api<AdminUser>("/me", { accessToken });
    if (user.role !== "ADMIN") redirect("/session-expired");
    return user;
  } catch (e) {
    if (e instanceof ApiError && (e.status === 401 || e.status === 403)) redirect("/session-expired");
    throw e;
  }
});
