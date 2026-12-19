import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";

/**
 * Prisma 7 has no built-in connection handling: every client needs a driver adapter.
 * Scripts in this folder (seeds, imports) get theirs from `DATABASE_URL`, exactly like the
 * API's `PrismaService` does from its validated env.
 */
export function createScriptClient(): PrismaClient {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("DATABASE_URL is not set");
  return new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
}
