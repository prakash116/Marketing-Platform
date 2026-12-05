import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { parseEnv } from "node:util";

export const API_ROOT = resolve(__dirname, "..");
export const TEST_DB_NAME = "aurevia_test";

function withDatabase(url: string, db: string): string {
  const parsed = new URL(url);
  parsed.pathname = `/${db}`;
  return parsed.toString();
}

function withRedisDb(url: string, db: number): string {
  const parsed = new URL(url);
  parsed.pathname = `/${db}`;
  return parsed.toString();
}

/**
 * Build the e2e environment: values from the shell win, then `apps/api/.env`, then `.env.example`.
 * The database is always forced to `aurevia_test` and Redis to db 1, so tests never touch dev data.
 */
export function applyTestEnv(): void {
  // `.env` first, then `.env.example` fills any key a stale local `.env` is missing.
  for (const name of [".env", ".env.example"]) {
    const file = resolve(API_ROOT, name);
    if (!existsSync(file)) continue;
    for (const [key, value] of Object.entries(parseEnv(readFileSync(file, "utf8")))) {
      if (process.env[key] === undefined && value !== undefined) process.env[key] = value;
    }
  }
  // e2e always uses the static OTP provider, with a larger pool of test phones
  // (+919000000001 … +919000000099) so every spec can use fresh users.
  process.env.OTP_PROVIDER = "static";
  // The auth/throttler suites assert the rate limits, so a dev .env that disables them
  // (OTP_DISABLE_RATE_LIMITS=true for Playwright) must never leak into this env.
  process.env.OTP_DISABLE_RATE_LIMITS = "false";
  process.env.OTP_STATIC_CODE ??= "123456";
  const pool = Array.from({ length: 99 }, (_, i) => `+9190000000${String(i + 1).padStart(2, "0")}`);
  process.env.OTP_TEST_PHONES = [
    ...(process.env.OTP_TEST_PHONES ?? "").split(",").filter(Boolean),
    ...pool,
  ].join(",");

  process.env.NODE_ENV = "test";
  // Lets health.e2e-spec.ts assert both sides of the readiness gate: what the
  // public sees, and the dependency detail an internal caller gets.
  process.env.HEALTH_INTERNAL_TOKEN ??= "e2e-health-internal-token-0123456789";
  process.env.LOG_LEVEL = process.env.TEST_LOG_LEVEL ?? "silent";
  process.env.SWAGGER_ENABLED = "true";
  process.env.DATABASE_URL =
    process.env.TEST_DATABASE_URL ?? withDatabase(process.env.DATABASE_URL ?? "", TEST_DB_NAME);
  process.env.REDIS_URL = process.env.TEST_REDIS_URL ?? withRedisDb(process.env.REDIS_URL ?? "", 1);
}
