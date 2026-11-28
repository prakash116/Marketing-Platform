import { existsSync } from "node:fs";
import { resolve } from "node:path";

/**
 * Local development convenience: load `apps/api/.env` if present.
 * Never used in production, where env comes from the container/compose file.
 * Variables already set in the shell win over the file.
 */
if (process.env.NODE_ENV !== "production") {
  const file = resolve(process.cwd(), ".env");
  if (existsSync(file)) process.loadEnvFile(file);
}
