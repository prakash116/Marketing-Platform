// Copies `public/` and `.next/static` into the standalone output so
// `node <standalone>/server.js` can serve them without a CDN.
// Plain Node so it behaves the same in PowerShell, Git Bash and CI.
import { cpSync, existsSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const standalone = join(root, ".next", "standalone");

if (!existsSync(standalone)) {
  console.error(`Standalone output not found at ${standalone}. Run "next build" first.`);
  process.exit(1);
}

/**
 * In a monorepo, Next.js reproduces the workspace layout inside the standalone
 * bundle, so the server lands at `.next/standalone/apps/web/server.js` rather
 * than at the root. Find it instead of hard-coding either shape.
 */
function findServerDir(dir, depth = 0) {
  if (existsSync(join(dir, "server.js"))) return dir;
  if (depth >= 4) return null;
  for (const entry of readdirSync(dir)) {
    if (entry === "node_modules") continue;
    const child = join(dir, entry);
    if (!statSync(child).isDirectory()) continue;
    const found = findServerDir(child, depth + 1);
    if (found) return found;
  }
  return null;
}

const appDir = findServerDir(standalone);
if (!appDir) {
  console.error(`No server.js found under ${standalone}. Did "next build" change its output?`);
  process.exit(1);
}

// public/ may be absent in a fresh checkout (git does not track empty folders).
const publicDir = join(root, "public");
if (existsSync(publicDir)) {
  cpSync(publicDir, join(appDir, "public"), { recursive: true });
}
cpSync(join(root, ".next", "static"), join(appDir, ".next", "static"), { recursive: true });

console.log(`Copied public/ and .next/static into ${appDir}`);
