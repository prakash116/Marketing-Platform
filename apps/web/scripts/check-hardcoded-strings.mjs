/**
 * i18n readiness check: flags user-visible text written directly in JSX.
 *
 * The convention is that every string a user reads lives in a `copy.ts` beside
 * the feature, so adding a language later is a translation job rather than a
 * refactor of every component. `next-intl` is NOT installed yet (see the TODO
 * in docs/i18n.md); this script is what keeps the codebase ready for it.
 *
 * It is a lint, not a compiler: it looks for text nodes between JSX tags and
 * for user-facing string attributes. Known non-text cases are skipped, and
 * anything it gets wrong can be silenced with `{/* i18n-ignore *\/}` on the
 * line before.
 *
 * Exit 1 lists every offender with file:line so it is navigable.
 */
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";

const ROOT = process.cwd();
const SRC = join(ROOT, "src");

/**
 * Files whose strings are not user-visible UI copy.
 *
 * Matched against a forward-slash path, so these patterns work the same on
 * Windows (where `path.join` produces backslashes) as on Linux.
 */
const SKIP_FILES = [
  /\/copy\.ts$/,
  /\.test\.tsx?$/,
  /\.spec\.tsx?$/,
  /\/src\/db\//,
  /\/src\/mocks\//,
  /\/src\/config\//,
  /\/src\/lib\//,
  /\/src\/stores\//,
  /\/src\/types\//,
  /\/src\/proxy\.ts$/,
  // Replaces the document and cannot import the design system, let alone copy.
  /\/app\/global-error\.tsx$/,
  // A showcase page: its literal strings are the specimens being demonstrated
  // ("Body 14 / 22", "Primary", "Ghost"), not product copy to translate.
  /\/app\/design-system\/page\.tsx$/,
];

/** `C:\a\b` -> `C:/a/b`, so one set of patterns works on every platform. */
const toPosix = (filePath) => filePath.split(sep).join("/");

/** Attributes whose value is read out by a screen reader or shown as a tooltip. */
const TEXT_ATTRS = ["aria-label", "title", "placeholder", "alt"];

function walk(dir) {
  const out = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) out.push(...walk(full));
    else if (/\.tsx$/.test(full)) out.push(full);
  }
  return out;
}

/** Text that is punctuation, a number, an icon or an entity is not copy. */
function isCopy(text) {
  const trimmed = text.trim();
  if (trimmed.length < 2) return false;
  if (!/[A-Za-z]{2}/.test(trimmed)) return false;
  if (/^&[a-z]+;$/.test(trimmed)) return false;
  // A lone word in braces is an expression, not literal text.
  if (/^\{.*\}$/.test(trimmed)) return false;
  return true;
}

const findings = [];

for (const file of walk(SRC)) {
  if (SKIP_FILES.some((pattern) => pattern.test(toPosix(file)))) continue;

  const source = readFileSync(file, "utf8");
  const lines = source.split("\n");

  lines.forEach((line, index) => {
    if (lines[index - 1]?.includes("i18n-ignore")) return;
    if (line.trim().startsWith("//") || line.trim().startsWith("*")) return;

    // 1. Text between tags: >Some text<
    for (const match of line.matchAll(/>([^<>{}\n]+)</g)) {
      if (isCopy(match[1])) {
        findings.push({ file, line: index + 1, text: match[1].trim(), kind: "JSX text" });
      }
    }

    // 2. A literal in a user-facing attribute.
    for (const attr of TEXT_ATTRS) {
      const match = new RegExp(`${attr}="([^"]{2,})"`).exec(line);
      if (match && isCopy(match[1])) {
        findings.push({ file, line: index + 1, text: `${attr}="${match[1]}"`, kind: "attribute" });
      }
    }
  });
}

if (findings.length) {
  console.error(`Found ${findings.length} hard-coded user-facing string(s).\n`);
  console.error("Move each into the feature's copy.ts and reference it from the component.");
  console.error("If a line is a false positive, put {/* i18n-ignore */} above it.\n");
  for (const finding of findings) {
    console.error(
      `  ${toPosix(relative(ROOT, finding.file))}:${finding.line}  [${finding.kind}]  ${finding.text}`,
    );
  }
  process.exit(1);
}

console.log("No hard-coded user-facing strings found.");
