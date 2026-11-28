import { spawnSync } from "node:child_process";
import { API_ROOT } from "./test-env";

/**
 * Boots the real entrypoint (src/main.ts) in a child process, exactly like `pnpm dev`/production,
 * and checks it exits non-zero with a clear message instead of starting half-configured.
 */
describe("Config (e2e)", () => {
  it("refuses to start when DATABASE_URL is missing", () => {
    const result = spawnSync(process.execPath, ["--import", "tsx", "src/main.ts"], {
      cwd: API_ROOT,
      // Empty counts as "missing" and also stops src/load-env.ts from filling it from .env.
      env: { ...process.env, DATABASE_URL: "", PORT: "0" },
      encoding: "utf8",
      timeout: 60_000,
    });

    expect(result.error).toBeUndefined();
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("Invalid environment variables");
    expect(result.stderr).toContain("DATABASE_URL");
  });

  it("refuses to start when a value is invalid", () => {
    const result = spawnSync(process.execPath, ["--import", "tsx", "src/main.ts"], {
      cwd: API_ROOT,
      env: { ...process.env, REDIS_URL: "http://not-redis", PORT: "0" },
      encoding: "utf8",
      timeout: 60_000,
    });
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("REDIS_URL");
  });
});
