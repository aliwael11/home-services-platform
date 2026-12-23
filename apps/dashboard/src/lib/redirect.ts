const BASE = "http://dashboard.invalid";

/**
 * Only same-site paths, so `?from=https://evil.example` can't send the admin elsewhere after login.
 * The value is parsed the way a browser does it, because browsers drop tabs and new lines and
 * read a backslash as a slash: "/<tab>/evil.example" is another site.
 */
export function safeRedirectPath(value: unknown): string {
  if (typeof value !== "string" || !value.startsWith("/") || !URL.canParse(value, BASE)) return "/";
  const url = new URL(value, BASE);
  if (url.origin !== BASE || url.pathname.startsWith("//") || url.pathname.startsWith("/login")) return "/";
  return url.pathname + url.search + url.hash;
}
