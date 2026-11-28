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
  const file = [".env", ".env.example"].map((f) => resolve(API_ROOT, f)).find(existsSync);
  const fromFile = file ? parseEnv(readFileSync(file, "utf8")) : {};
  for (const [key, value] of Object.entries(fromFile)) {
    if (process.env[key] === undefined && value !== undefined) process.env[key] = value;
  }

  process.env.NODE_ENV = "test";
  process.env.LOG_LEVEL = process.env.TEST_LOG_LEVEL ?? "silent";
  process.env.SWAGGER_ENABLED = "true";
  process.env.DATABASE_URL =
    process.env.TEST_DATABASE_URL ?? withDatabase(process.env.DATABASE_URL ?? "", TEST_DB_NAME);
  process.env.REDIS_URL = process.env.TEST_REDIS_URL ?? withRedisDb(process.env.REDIS_URL ?? "", 1);
}
