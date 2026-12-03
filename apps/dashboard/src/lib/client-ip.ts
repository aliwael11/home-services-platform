/**
 * The browser's IP, taken from `X-Forwarded-For` only as far as we trust it.
 *
 * Each proxy APPENDS the address it received the request from, so only the last
 * `trustedHops` entries were written by our own infrastructure; anything before
 * them could have been typed by the client. With 0 hops (dashboard exposed directly)
 * the header can't be trusted at all and we forward nothing.
 */
export function clientIpFrom(forwardedFor: string | null, trustedHops: number): string | null {
  if (!forwardedFor || trustedHops <= 0) return null;
  const chain = forwardedFor
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  return chain.at(-trustedHops) ?? null;
}
