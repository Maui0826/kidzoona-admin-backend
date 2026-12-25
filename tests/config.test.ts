import { describe, expect, it } from "vitest";
import { parseConfig } from "../src/config/env.js";

describe("runtime configuration", () => {
  it("uses non-secret local defaults and allows missing DB bootstrap in development", () => {
    const config = parseConfig({});
    expect(config.nodeEnv).toBe("development");
    expect(config.port).toBe(3000);
    expect(config.databaseUrl).toBeUndefined();
  });

  it("rejects malformed numeric configuration", () => {
    expect(() => parseConfig({ PORT: "not-a-port" })).toThrow(
      "Invalid environment configuration: PORT",
    );
  });

  it("requires a non-local allowlist in production", () => {
    expect(() => parseConfig({ NODE_ENV: "production" })).toThrow(
      "Production CORS_ORIGINS must be explicitly configured",
    );
    expect(
      parseConfig({
        NODE_ENV: "production",
        CORS_ORIGINS: "https://admin.example.test",
      }).corsOrigins,
    ).toEqual(["https://admin.example.test"]);
  });

  it("rejects wildcard and path-based CORS values", () => {
    expect(() => parseConfig({ CORS_ORIGINS: "*" })).toThrow(
      "CORS_ORIGINS must contain only explicit HTTP(S) origins",
    );
    expect(() =>
      parseConfig({ CORS_ORIGINS: "https://admin.example.test/path" }),
    ).toThrow("CORS_ORIGINS must contain only explicit HTTP(S) origins");
  });
});
