/**
 * Reads the payload of our own access token WITHOUT verifying the signature.
 * Only used to route the user (logged in or not, token about to expire).
 * The API verifies every token on every call, so a forged token gets nothing.
 */
export interface AccessTokenPayload {
  sub: string;
  role: "CUSTOMER" | "ADMIN";
  exp: number;
}

export function decodeAccessToken(token: string): AccessTokenPayload | null {
  const part = token.split(".")[1];
  if (!part) return null;
  try {
    const json = atob(part.replace(/-/g, "+").replace(/_/g, "/"));
    const payload = JSON.parse(json) as Partial<AccessTokenPayload>;
    if (typeof payload.sub !== "string" || typeof payload.exp !== "number") return null;
    if (payload.role !== "ADMIN" && payload.role !== "CUSTOMER") return null;
    return payload as AccessTokenPayload;
  } catch {
    return null;
  }
}

/** True for an admin token that is still valid for at least `marginSeconds`. */
export function isUsableAdminToken(
  token: string | undefined,
  nowMs = Date.now(),
  marginSeconds = 30,
): boolean {
  if (!token) return false;
  const payload = decodeAccessToken(token);
  return payload?.role === "ADMIN" && payload.exp * 1000 > nowMs + marginSeconds * 1000;
}
