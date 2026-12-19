import { existsSync } from "node:fs";
import path from "node:path";
import { defineConfig } from "prisma/config";

// With a config file Prisma no longer auto-loads `.env`. Load it for local dev; variables
// already set in the environment (CI, Docker, e2e setup) take precedence.
const envFile = path.join(__dirname, ".env");
if (existsSync(envFile)) process.loadEnvFile(envFile);

// `generate` (run by lint, typecheck, build and the Docker image) needs no database, so the URL is
// optional here. Commands that do connect (migrate, studio, db seed) fail with a clear Prisma error
// when it is missing instead of the config file refusing to load.
const databaseUrl = process.env.DATABASE_URL;

export default defineConfig({
  schema: path.join("prisma", "schema.prisma"),
  migrations: {
    path: path.join("prisma", "migrations"),
    seed: "tsx prisma/seed.ts",
  },
  ...(databaseUrl ? { datasource: { url: databaseUrl } } : {}),
});
