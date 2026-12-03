import { NextResponse, type NextRequest } from "next/server";
import { config as appConfig } from "@/lib/config";
import { clientIpFrom } from "@/lib/client-ip";
import { isUsableAdminToken } from "@/lib/jwt";
import { ACCESS_COOKIE, REFRESH_COOKIE, sessionCookies } from "@/lib/session";

/**
 * Guards every page:
 * - valid admin access token → continue
 * - expired, but a refresh token → rotate it with the API, then continue
 * - otherwise → /login
 */
export async function middleware(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  const access = req.cookies.get(ACCESS_COOKIE)?.value;
  const refresh = req.cookies.get(REFRESH_COOKIE)?.value;
  const onLogin = pathname === "/login";
  if (pathname === "/session-expired") return NextResponse.next();

  if (isUsableAdminToken(access)) {
    return onLogin ? NextResponse.redirect(new URL("/", req.url)) : NextResponse.next();
  }

  if (refresh) {
    const clientIp = clientIpFrom(req.headers.get("x-forwarded-for"), appConfig.TRUSTED_PROXY_HOPS);
    const tokens = await rotate(refresh, clientIp);
    if (tokens && isUsableAdminToken(tokens.accessToken)) {
      const cookies = sessionCookies(tokens);
      // Pass the new tokens to this request's server components too, not only to the browser.
      for (const c of cookies) req.cookies.set(c.name, c.value);
      const res = onLogin
        ? NextResponse.redirect(new URL("/", req.url))
        : NextResponse.next({ request: { headers: req.headers } });
      for (const c of cookies) res.cookies.set(c);
      return res;
    }
  }

  if (onLogin) return clear(NextResponse.next());
  const login = new URL("/login", req.url);
  if (pathname !== "/") login.searchParams.set("from", pathname + search);
  return clear(NextResponse.redirect(login));
}

async function rotate(refreshToken: string, clientIp: string | null) {
  try {
    const res = await fetch(`${appConfig.API_URL}/auth/refresh`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        ...(clientIp && { "x-forwarded-for": clientIp }),
      },
      body: JSON.stringify({ refreshToken }),
      cache: "no-store",
    });
    if (!res.ok) return null;
    return (await res.json()) as { accessToken: string; refreshToken: string; expiresIn: number };
  } catch {
    return null;
  }
}

function clear(res: NextResponse) {
  res.cookies.delete(ACCESS_COOKIE);
  res.cookies.delete(REFRESH_COOKIE);
  return res;
}

export const config = {
  // Everything except Next internals and static files.
  matcher: ["/((?!_next/|favicon.ico).*)"],
};
