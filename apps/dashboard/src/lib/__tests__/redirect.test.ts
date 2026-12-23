import { describe, expect, it } from "vitest";
import { safeRedirectPath } from "../redirect";

describe("safeRedirectPath", () => {
  it("keeps same-site paths", () => {
    expect(safeRedirectPath("/orders?status=new")).toBe("/orders?status=new");
  });

  it.each([
    undefined,
    42,
    "",
    "orders",
    "https://evil.example",
    "//evil.example",
    "/\\evil.example",
    "/\t/evil.example",
    "/\n/evil.example",
    "/.//evil.example",
    "/login",
  ])("falls back to / for %j", (value) => expect(safeRedirectPath(value)).toBe("/"));
});
