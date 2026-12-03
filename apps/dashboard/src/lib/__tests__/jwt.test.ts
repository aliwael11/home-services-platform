import { describe, expect, it } from "vitest";
import { decodeAccessToken, isUsableAdminToken } from "../jwt";

const NOW = Date.UTC(2026, 11, 3, 12, 0, 0);
const b64url = (o: object) =>
  btoa(JSON.stringify(o)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const token = (payload: object) => `${b64url({ alg: "HS256" })}.${b64url(payload)}.sig`;
const inSeconds = (s: number) => Math.floor(NOW / 1000) + s;

describe("decodeAccessToken", () => {
  it("reads sub, role and exp", () => {
    expect(decodeAccessToken(token({ sub: "u1", role: "ADMIN", exp: 10 }))).toEqual({
      sub: "u1",
      role: "ADMIN",
      exp: 10,
    });
  });

  it.each(["", "abc", "a.b.c", "a.!!!.c", token({ sub: "u1", role: "ROOT", exp: 1 })])(
    "returns null for %j",
    (t) => expect(decodeAccessToken(t)).toBeNull(),
  );
});

describe("isUsableAdminToken", () => {
  it("accepts an admin token valid for more than 30 seconds", () => {
    expect(isUsableAdminToken(token({ sub: "u1", role: "ADMIN", exp: inSeconds(600) }), NOW)).toBe(true);
  });

  it("refuses customer, expiring, expired and missing tokens", () => {
    expect(isUsableAdminToken(token({ sub: "u1", role: "CUSTOMER", exp: inSeconds(600) }), NOW)).toBe(false);
    expect(isUsableAdminToken(token({ sub: "u1", role: "ADMIN", exp: inSeconds(10) }), NOW)).toBe(false);
    expect(isUsableAdminToken(token({ sub: "u1", role: "ADMIN", exp: inSeconds(-10) }), NOW)).toBe(false);
    expect(isUsableAdminToken(undefined, NOW)).toBe(false);
  });
});
