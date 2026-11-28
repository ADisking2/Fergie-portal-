import { describe, expect, it } from "vitest";
import { connectionConfig } from "@/db/connection";

const NEON =
  "postgresql://fergie_owner:pw@ep-cool-name-a1b2c3-pooler.us-east-2.aws.neon.tech/neondb?sslmode=require&channel_binding=require";

describe("connectionConfig", () => {
  it("uses TLS for Neon and drops params postgres.js would forward", () => {
    const c = connectionConfig(NEON, {});
    expect(c.ssl).toBe("require");
    expect(c.url).not.toMatch(/sslmode|channel_binding/);
    expect(c.url).toContain("ep-cool-name-a1b2c3-pooler.us-east-2.aws.neon.tech/neondb");
  });

  it("turns off prepared statements on Neon's pooled host only", () => {
    expect(connectionConfig(NEON, {}).prepare).toBe(false);
    expect(connectionConfig(NEON.replace("-pooler", ""), {}).prepare).toBe(true);
  });

  it("uses no TLS for local Docker Postgres", () => {
    expect(connectionConfig("postgres://fergie:fergie@localhost:5432/fergie", {}).ssl).toBe(false);
    expect(connectionConfig("postgres://fergie:fergie@db:5432/fergie", {}).ssl).toBe(false);
  });

  it("defaults hosted databases to TLS and honours explicit settings", () => {
    expect(connectionConfig("postgres://u:p@example.com/db", {}).ssl).toBe("require");
    expect(connectionConfig("postgres://u:p@example.com/db?sslmode=verify-full", {}).ssl).toBe("verify-full");
    expect(connectionConfig("postgres://u:p@example.com/db?sslmode=disable", {}).ssl).toBe(false);
    expect(connectionConfig("postgres://u:p@example.com/db", { DATABASE_SSL: "false" }).ssl).toBe(false);
  });

  it("explains a bad connection string", () => {
    expect(() => connectionConfig("", {})).toThrow(/not set/);
    expect(() => connectionConfig("mysql://x@y/z", {})).toThrow(/postgres/);
  });
});
