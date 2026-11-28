import { next } from "@aurevia/eslint-config/next";
import pluginQuery from "@tanstack/eslint-plugin-query";

const eslintConfig = [
  ...next({ tsconfigRootDir: import.meta.dirname }),
  // TanStack Query best practices (web-only, so it stays out of the shared config).
  ...pluginQuery.configs["flat/recommended"],
];

export default eslintConfig;
