import { z } from "zod";

/** Server-side settings (no NEXT_PUBLIC_ prefix, so never sent to the browser). The browser never talks to the API directly (ADR-0004). */
const schema = z.object({
  API_URL: z.url().default("http://localhost:3000/api/v1"),
  /** Proxies in front of the dashboard that append to X-Forwarded-For (0 = none, e.g. local dev). */
  TRUSTED_PROXY_HOPS: z.coerce.number().int().min(0).max(5).default(0),
});

export const config = schema.parse({
  API_URL: process.env.API_URL,
  TRUSTED_PROXY_HOPS: process.env.TRUSTED_PROXY_HOPS,
});
