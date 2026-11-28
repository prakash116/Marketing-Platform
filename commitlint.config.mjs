/** @type {import("@commitlint/types").UserConfig} */
const config = {
  extends: ["@commitlint/config-conventional"],
  rules: {
    "subject-case": [2, "never", ["start-case", "pascal-case", "upper-case"]],
    "header-max-length": [2, "always", 100],
    /*
     * config-conventional's list plus `security`. Security work is neither a
     * feature nor a fix and is worth finding in the log on its own, so it gets
     * its own type rather than hiding under chore.
     */
    "type-enum": [
      2,
      "always",
      [
        "build",
        "chore",
        "ci",
        "docs",
        "feat",
        "fix",
        "perf",
        "refactor",
        "revert",
        "security",
        "style",
        "test",
      ],
    ],
  },
};

export default config;
