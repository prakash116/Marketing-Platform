import { execSync } from "node:child_process";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";
import { Redis } from "ioredis";
import { buildRedisOptions } from "../src/infra/redis/redis.connection";
import { API_ROOT, TEST_DB_NAME, applyTestEnv } from "./test-env";

/**
 * Reset the e2e database before the run: create it if missing, drop + recreate the `public`
 * schema, apply all migrations. Also flush the test Redis db (throttler counters, queues).
 */
export default async function globalSetup(): Promise<void> {
  applyTestEnv();
  const url = new URL(process.env.DATABASE_URL!);
  const dbName = url.pathname.slice(1);
  if (!dbName.endsWith("_test")) {
    throw new Error(`Refusing to reset "${dbName}": e2e database name must end with "_test"`);
  }

  // 1. Ensure the database exists (connect to the default "postgres" db to create it).
  const adminUrl = new URL(url);
  adminUrl.pathname = "/postgres";
  const admin = new PrismaClient({
    adapter: new PrismaPg({ connectionString: adminUrl.toString() }),
  });
  try {
    const rows = await admin.$queryRaw<{ exists: boolean }[]>`
      SELECT EXISTS (SELECT 1 FROM pg_database WHERE datname = ${dbName}) AS "exists"`;
    if (!rows[0]?.exists) await admin.$executeRawUnsafe(`CREATE DATABASE "${dbName}"`);
  } finally {
    await admin.$disconnect();
  }

  // 2. Wipe the schema.
  const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: url.toString() }) });
  try {
    await prisma.$executeRawUnsafe("DROP SCHEMA IF EXISTS public CASCADE");
    await prisma.$executeRawUnsafe("CREATE SCHEMA public");
  } finally {
    await prisma.$disconnect();
  }

  // 3. Apply migrations exactly like production does.
  execSync("pnpm exec prisma migrate deploy", {
    cwd: API_ROOT,
    env: process.env,
    stdio: process.env.CI ? "inherit" : "pipe",
  });

  // 4. Fresh Redis test db.
  const redis = new Redis(buildRedisOptions(process.env.REDIS_URL!, { lazyConnect: true }));
  try {
    await redis.connect();
    await redis.flushdb();
  } finally {
    redis.disconnect();
  }

  if (TEST_DB_NAME !== dbName) {
    // eslint-disable-next-line no-console
    console.warn(`e2e using custom database "${dbName}"`);
  }
}
