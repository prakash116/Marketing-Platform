/**
 * Fails the build when the home page's first-load JavaScript grows past budget.
 *
 * "First load JS" is everything the browser must download before the page is
 * interactive: the shared framework chunks, the polyfills and the route's own
 * chunks. It is the number that tracks how the page feels on a mid-tier phone,
 * and it only creeps upward unless something watches it.
 *
 * Note on granularity: Turbopack's build-manifest currently lists the same
 * shared chunk set for every route, so this measures the shared baseline rather
 * than a per-route delta. That is the number that moves when someone pulls a
 * heavy dependency into a Client Component, which is the regression worth
 * catching. Sizes are raw bytes, not gzipped, so they are stable across
 * compression settings.
 *
 * Raise the budget deliberately, in a commit that says why, not as a drive-by
 * fix for a red build.
 */
import { readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const BUDGET_PATH = join(root, "bundle-budget.json");
const MANIFEST_PATH = join(root, ".next", "build-manifest.json");
const KB = 1024;

const budget = JSON.parse(readFileSync(BUDGET_PATH, "utf8"));

let manifest;
try {
  manifest = JSON.parse(readFileSync(MANIFEST_PATH, "utf8"));
} catch {
  console.error(`Could not read ${MANIFEST_PATH}. Run "pnpm build" first.`);
  process.exit(1);
}

const shared = [...(manifest.rootMainFiles ?? []), ...(manifest.polyfillFiles ?? [])];
const groups = manifest.pagesChunkGroupBootstrapParams ?? {};

function firstLoadKb(route) {
  const group = groups[route];
  if (!group) {
    console.error(
      `Route "${route}" is not in the build manifest. Known routes:\n  ${Object.keys(groups).join("\n  ")}`,
    );
    process.exit(1);
  }
  const files = new Set([...shared, ...(group.otherChunks ?? [])]);
  let bytes = 0;
  for (const file of files) {
    if (!file.endsWith(".js")) continue;
    try {
      bytes += statSync(join(root, ".next", file)).size;
    } catch {
      // Listed for the server build but not emitted to disk; not downloaded.
    }
  }
  return bytes / KB;
}

let failed = false;
const rows = [];

for (const [route, limits] of Object.entries(budget.routes)) {
  const actual = firstLoadKb(route);
  const limit = limits.firstLoadKb;
  const over = actual > limit;
  if (over) failed = true;
  rows.push({
    route,
    "first load": `${actual.toFixed(1)} KB`,
    budget: `${limit.toFixed(1)} KB`,
    headroom: `${(limit - actual).toFixed(1)} KB`,
    status: over ? "OVER BUDGET" : "ok",
  });
}

console.table(rows);

if (failed) {
  console.error(
    [
      "",
      "Bundle budget exceeded.",
      "",
      "  find what grew:  pnpm --filter @aurevia/web analyze",
      "  usual causes:    a new dependency pulled into a Client Component, or an",
      "                   icon/date library imported as a whole module",
      "",
      "  If the growth is intended, raise the number in apps/web/bundle-budget.json",
      "  in the same commit, and say why in the message.",
      "",
    ].join("\n"),
  );
  process.exit(1);
}

console.log("Bundle budget: ok");
