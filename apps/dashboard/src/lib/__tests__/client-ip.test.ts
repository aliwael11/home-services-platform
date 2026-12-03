import { describe, expect, it } from "vitest";
import { clientIpFrom } from "../client-ip";

describe("clientIpFrom", () => {
  it("trusts nothing when the dashboard has no proxy in front", () => {
    expect(clientIpFrom("6.6.6.6", 0)).toBeNull();
  });

  it("takes the address our load balancer appended, ignoring what the client typed", () => {
    expect(clientIpFrom("6.6.6.6, 198.51.100.7", 1)).toBe("198.51.100.7");
  });

  it("counts back the number of trusted hops", () => {
    expect(clientIpFrom("6.6.6.6, 198.51.100.7, 10.0.0.2", 2)).toBe("198.51.100.7");
  });

  it("returns null when the header is missing or too short", () => {
    expect(clientIpFrom(null, 1)).toBeNull();
    expect(clientIpFrom("198.51.100.7", 2)).toBeNull();
  });
});
