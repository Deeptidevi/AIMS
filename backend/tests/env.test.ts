import { describe, expect, it } from "vitest";
import { parseEnv } from "../src/config/env.js";

describe("Environment validation (parseEnv)", () => {
  const validEnv = {
    NODE_ENV: "development",
    PORT: "4000",
    LOG_LEVEL: "info",
    FRONTEND_URL: "http://localhost:5173",
    CORS_ORIGINS: "http://localhost:5173",
    DATABASE_URL: "postgresql://user:pass@ep-pooler.neon.tech/aim?sslmode=require",
    DIRECT_URL: "postgresql://user:pass@ep-direct.neon.tech/aim?sslmode=require",
    AUTH_SESSION_SECRET: "a_very_secure_test_secret_with_more_than_32_chars",
    AUTH_COOKIE_NAME: "aim_session",
    AUTH_SESSION_TTL_HOURS: "12",
    BCRYPT_SALT_ROUNDS: "10",
    COOKIE_SECURE: "false",
    COOKIE_SAME_SITE: "lax",
  };

  it("parses valid development Neon environment variables", () => {
    const parsed = parseEnv(validEnv);
    expect(parsed.PORT).toBe(4000);
    expect(parsed.COOKIE_SECURE).toBe(false);
    expect(parsed.DATABASE_URL).toContain("postgresql://");
  });

  it("rejects missing DATABASE_URL", () => {
    const { DATABASE_URL: _removed, ...rest } = validEnv;
    expect(() => parseEnv(rest)).toThrow(/DATABASE_URL/i);
  });

  it("rejects AUTH_SESSION_SECRET shorter than 32 chars", () => {
    expect(() =>
      parseEnv({ ...validEnv, AUTH_SESSION_SECRET: "too-short" }),
    ).toThrow(/AUTH_SESSION_SECRET/);
  });

  it("requires COOKIE_SECURE=true in production", () => {
    expect(() =>
      parseEnv({ ...validEnv, NODE_ENV: "production", COOKIE_SECURE: "false" }),
    ).toThrow(/COOKIE_SECURE must be true in production/);
  });

  it("requires COOKIE_SECURE=true when COOKIE_SAME_SITE=none", () => {
    expect(() =>
      parseEnv({ ...validEnv, COOKIE_SAME_SITE: "none", COOKIE_SECURE: "false" }),
    ).toThrow(/COOKIE_SAME_SITE=none requires COOKIE_SECURE=true/);
  });
});
