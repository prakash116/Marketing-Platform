import path from "node:path";

/**
 * ESLint flat config is resolved from the *current working directory*, not from
 * each linted file, so in a monorepo every staged file has to be handed to the
 * ESLint of the workspace that owns it. Prettier is root-owned and needs no split.
 */
const WORKSPACES = ["apps/web", "apps/api", "packages/shared", "packages/eslint-config"];

const toPosix = (p) => p.split(path.sep).join("/");
const quote = (p) => `"${p}"`;

function groupByWorkspace(files) {
  const groups = new Map();
  for (const file of files) {
    const rel = toPosix(path.relative(process.cwd(), file));
    const ws = WORKSPACES.find((w) => rel.startsWith(`${w}/`));
    if (!ws) continue; // root-level file: Prettier only
    if (!groups.has(ws)) groups.set(ws, []);
    groups.get(ws).push(toPosix(path.relative(ws, rel)));
  }
  return groups;
}

export default {
  "*.{ts,tsx,mts,cts}": (files) => {
    const commands = [];
    for (const [ws, relative] of groupByWorkspace(files)) {
      commands.push(
        `pnpm --dir ${ws} exec eslint --fix --max-warnings=0 ${relative.map(quote).join(" ")}`,
      );
    }
    commands.push(`prettier --write ${files.map(quote).join(" ")}`);
    return commands;
  },
  "*.{css,json,md,yml,yaml,mjs,cjs,js,jsx}": (files) =>
    `prettier --write ${files.map(quote).join(" ")}`,
};
