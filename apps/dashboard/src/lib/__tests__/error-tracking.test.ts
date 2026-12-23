import type { ErrorEvent } from "@sentry/browser";
import { describe, expect, it } from "vitest";
import { cleanEvent, createThrottle, maskText } from "../error-tracking/clean-event";

const event = (value: string, extra: Partial<ErrorEvent> = {}): ErrorEvent => ({
  type: undefined,
  exception: { values: [{ type: "Error", value }] },
  ...extra,
});

describe("error tracking (ADR-0011)", () => {
  it.each([
    ["failed for +966551234567", "failed for [number]"],
    ["no user sara@example.com", "no user [email]"],
    ["bad name سارة أحمد here", "bad name [text] here"],
    ['Unexpected token in "Sara, Abha"', 'Unexpected token in "…"'],
    ["INTERNAL_ERROR", "INTERNAL_ERROR"],
  ])("masks %s", (text, masked) => {
    expect(maskText(text)).toBe(masked);
  });

  it("drops every field that is not on the list", () => {
    const clean = cleanEvent(
      event("boom", {
        user: { ip_address: "203.0.113.7" },
        request: { url: "/orders?q=0551234567", headers: { cookie: "a=b" } },
        breadcrumbs: [{ message: "typed something" }],
        contexts: { app: { app_name: "x" } },
        extra: { secret: 1 },
        tags: { requestId: "req_1", phone: "0551234567" },
      }),
    );
    const sent = Object.entries(clean).filter(([, v]) => v !== undefined);
    expect(Object.fromEntries(sent)).toEqual({
      tags: { requestId: "req_1" },
      exception: { values: [{ type: "Error", value: "boom" }] },
    });
  });

  it("removes the search from a file's address", () => {
    const frames = [{ filename: "https://x.test/orders?q=0551234567#top", lineno: 1 }];
    const clean = cleanEvent({
      type: undefined,
      exception: { values: [{ type: "Error", value: "x", stacktrace: { frames } }] },
    });
    expect(clean.exception?.values?.[0].stacktrace?.frames?.[0].filename).toBe(
      "https://x.test/orders",
    );
  });

  it("sends the same error once in ten minutes", () => {
    let now = 0;
    const isNew = createThrottle(() => now);
    expect(isNew(event("NETWORK_ERROR"))).toBe(true);
    expect(isNew(event("NETWORK_ERROR"))).toBe(false);
    expect(isNew(event("other"))).toBe(true);
    now = 10 * 60_000;
    expect(isNew(event("NETWORK_ERROR"))).toBe(true);
  });
});
