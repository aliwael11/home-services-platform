"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { api } from "@/lib/api";
import { ACCESS_COOKIE, REFRESH_COOKIE } from "@/lib/session";

/** US-03 for staff: revoke the session on the API, then always forget it here. */
export async function logout(): Promise<void> {
  const jar = await cookies();
  const accessToken = jar.get(ACCESS_COOKIE)?.value;
  const refreshToken = jar.get(REFRESH_COOKIE)?.value;
  if (accessToken && refreshToken) {
    await api("/auth/logout", { method: "POST", accessToken, body: { refreshToken } }).catch(
      () => undefined, // best effort: the refresh token expires on its own
    );
  }
  jar.delete(ACCESS_COOKIE);
  jar.delete(REFRESH_COOKIE);
  redirect("/login");
}
