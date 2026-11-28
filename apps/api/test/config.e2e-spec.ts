import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { API_ROOT } from "./test-env";

// The built app, exactly what production runs. (tsx/esbuild cannot be used here: it does not
// emit the decorator metadata Nest DI needs.) `pnpm test:e2e` builds first via turbo.
const MAIN = resolve(API_ROOT, "dist/main.js");

/**
 * Boots the real entrypoint in a child process and checks it exits non-zero with a clear
 * message instead of starting half-configured.
 */
describe("Config (e2e)", () => {
  beforeAll(() => {
    if (!existsSync(MAIN))
      throw new Error("dist/main.js missing: run `pnpm --filter api build` first");
  });

  it("refuses to start when DATABASE_URL is missing", () => {
    const result = spawnSync(process.execPath, [MAIN], {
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
    const result = spawnSync(process.execPath, [MAIN], {
      cwd: API_ROOT,
      env: { ...process.env, REDIS_URL: "http://not-redis", PORT: "0" },
      encoding: "utf8",
      timeout: 60_000,
    });
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("REDIS_URL");
  });
});
