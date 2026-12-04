import { describe, expect, it } from "vitest";
import { isCurrentSection, NAV } from "../nav";

describe("sidebar", () => {
  it.each([
    ["/orders", "/orders", true],
    ["/orders", "/orders/0190-abc", true],
    ["/teams", "/teams", true],
    ["/services", "/services", true],
    ["/orders", "/teams", false],
    ["/orders", "/orders-archive", false],
  ])("%s is current on %s: %s", (href, pathname, expected) => {
    expect(isCurrentSection(href, pathname)).toBe(expected);
  });

  it("links the sections that exist and marks the rest as coming soon", () => {
    expect(NAV.map((n) => [n.label, n.href])).toEqual([
      ["الطلبات", "/orders"],
      ["الخدمات والأسعار", "/services"],
      ["الفرق", "/teams"],
      ["التقارير", null],
    ]);
  });
});
