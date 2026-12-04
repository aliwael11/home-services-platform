import { describe, expect, it } from "vitest";
import { parseConfig } from "../config";

describe("dashboard config (staging on Vercel, ADR-0008)", () => {
  it("defaults to the local API", () => {
    expect(parseConfig({})).toEqual({ API_URL: "http://localhost:3000/api/v1", TRUSTED_PROXY_HOPS: 0 });
  });

  it("accepts an https API in production", () => {
    const c = parseConfig({
      NODE_ENV: "production",
      API_URL: "https://altamayoz-api-staging.onrender.com/api/v1",
      TRUSTED_PROXY_HOPS: "1",
    });
    expect(c).toEqual({ API_URL: "https://altamayoz-api-staging.onrender.com/api/v1", TRUSTED_PROXY_HOPS: 1 });
  });

  it("refuses a plain http API in production: passwords and tokens would travel unencrypted", () => {
    expect(() => parseConfig({ NODE_ENV: "production", API_URL: "http://api.example.com/api/v1" })).toThrow(
      /must use https/,
    );
  });

  it.each(["http://localhost:3000/api/v1", "http://127.0.0.1:3000/api/v1"])(
    "allows %s in a production build on the same machine",
    (url) => {
      expect(parseConfig({ NODE_ENV: "production", API_URL: url }).API_URL).toBe(url);
    },
  );

  it("allows plain http in development", () => {
    expect(parseConfig({ API_URL: "http://192.168.1.5:3000/api/v1" }).API_URL).toBe("http://192.168.1.5:3000/api/v1");
  });
});
