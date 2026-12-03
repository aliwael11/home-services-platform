"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { api, ApiError, type AdminUser, type AuthTokens } from "@/lib/api";
import { clientIpFrom } from "@/lib/client-ip";
import { config } from "@/lib/config";
import { errorMessage } from "@/lib/messages";
import { safeRedirectPath } from "@/lib/redirect";
import { sessionCookies } from "@/lib/session";

export interface LoginState {
  email: string;
  error?: string;
}

const form = z.object({
  email: z.email().max(254),
  password: z.string().min(1).max(200),
});

/** US-12. Runs on the server: the password and tokens never pass through page JavaScript. */
export async function login(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const email = String(formData.get("email") ?? "").trim();
  const parsed = form.safeParse({ email, password: formData.get("password") });
  if (!parsed.success) return { email, error: errorMessage("VALIDATION_FAILED") };

  let result: AuthTokens & { user: AdminUser };
  try {
    result = await api("/admin/auth/login", {
      method: "POST",
      body: parsed.data,
      clientIp: clientIpFrom((await headers()).get("x-forwarded-for"), config.TRUSTED_PROXY_HOPS),
    });
  } catch (e) {
    return { email, error: errorMessage(e instanceof ApiError ? e.code : "UNKNOWN_ERROR") };
  }

  const jar = await cookies();
  for (const c of sessionCookies(result)) jar.set(c);
  redirect(safeRedirectPath(formData.get("from")));
}
