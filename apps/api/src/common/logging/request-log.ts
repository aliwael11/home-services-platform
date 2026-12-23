/** Never write credentials, or what an admin searched for (often a phone number), to logs. */
export const REDACTED_PATHS = [
  'req.headers.authorization',
  'req.headers.cookie',
  'req.query.q',
];

/** `req.query` is logged on its own, with `q` redacted, so the URL must not repeat it (NFR-PRV-02). */
export function withoutQueryString<T extends { url: string }>(req: T): T {
  req.url = req.url.split('?', 1)[0];
  return req;
}
