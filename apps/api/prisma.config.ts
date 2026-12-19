import { existsSync } from "node:fs";
import path from "node:path";
import { defineConfig, env } from "prisma/config";

// With a config file Prisma no longer auto-loads `.env`. Load it for local dev; variables
// already set in the environment (CI, Docker, e2e setup) take precedence.
const envFile = path.join(__dirname, ".env");
if (existsSync(envFile)) process.loadEnvFile(envFile);

export default defineConfig({
  schema: path.join("prisma", "schema.prisma"),
  migrations: {
    path: path.join("prisma", "migrations"),
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    url: env("DATABASE_URL"),
  },
});
