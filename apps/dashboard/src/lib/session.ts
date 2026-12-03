/**
 * The session lives in two HttpOnly cookies, so page JavaScript can never read the tokens (ADR-0004).
 * SameSite=Strict: other sites can't make the browser send them (CSRF).
 */
export const ACCESS_COOKIE = "at_session";
export const REFRESH_COOKIE = "rt_session";

export interface SessionCookie {
  name: string;
  value: string;
  maxAge: number;
  httpOnly: true;
  secure: boolean;
  sameSite: "strict";
  path: "/";
}

const base = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "strict",
  path: "/",
} as const;

export function sessionCookies(tokens: {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}): SessionCookie[] {
  return [
    { ...base, name: ACCESS_COOKIE, value: tokens.accessToken, maxAge: tokens.expiresIn },
    { ...base, name: REFRESH_COOKIE, value: tokens.refreshToken, maxAge: 30 * 24 * 60 * 60 },
  ];
}
