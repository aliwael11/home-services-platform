import { z } from "zod";

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"]);

/** Server-side settings (no NEXT_PUBLIC_ prefix, so never sent to the browser). The browser never talks to the API directly (ADR-0004). */
const schema = z.object({
  NODE_ENV: z.string().optional(),
  API_URL: z.url().default("http://localhost:3000/api/v1"),
  /** Proxies in front of the dashboard that append to X-Forwarded-For (0 = none, e.g. local dev; 1 on Vercel). */
  TRUSTED_PROXY_HOPS: z.coerce.number().int().min(0).max(5).default(0),
});

/**
 * A production build sends admin passwords and tokens to API_URL, so it must be HTTPS,
 * except for an API on the same machine (local `next build` / `next start`).
 */
export function parseConfig(env: Record<string, string | undefined>) {
  const parsed = schema
    .refine(
      (c) => {
        if (c.NODE_ENV !== "production") return true;
        const url = new URL(c.API_URL);
        return url.protocol === "https:" || LOCAL_HOSTS.has(url.hostname);
      },
      { message: "API_URL must use https in production", path: ["API_URL"] },
    )
    .parse(env);
  return { API_URL: parsed.API_URL, TRUSTED_PROXY_HOPS: parsed.TRUSTED_PROXY_HOPS };
}

export const config = parseConfig({
  NODE_ENV: process.env.NODE_ENV,
  API_URL: process.env.API_URL,
  TRUSTED_PROXY_HOPS: process.env.TRUSTED_PROXY_HOPS,
});
