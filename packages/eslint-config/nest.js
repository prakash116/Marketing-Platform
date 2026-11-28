import tseslint from "typescript-eslint";
import { base } from "./base.js";

/**
 * NestJS flavour: decorators and DI rely on runtime class references, so
 * `consistent-type-imports` must not turn injected classes into type-only imports.
 * @param {{ tsconfigRootDir: string }} options
 */
export function nest({ tsconfigRootDir }) {
  return tseslint.config(
    ...base({ tsconfigRootDir }),
    {
      rules: {
        "@typescript-eslint/consistent-type-imports": "off",
        "@typescript-eslint/no-extraneous-class": "off",
        "@typescript-eslint/require-await": "off",
      },
    },
    {
      files: ["**/*.spec.ts", "**/*.e2e-spec.ts", "test/**/*.ts"],
      rules: {
        "@typescript-eslint/no-unsafe-assignment": "off",
        "@typescript-eslint/no-unsafe-member-access": "off",
        "@typescript-eslint/no-unsafe-argument": "off",
        "@typescript-eslint/no-unsafe-call": "off",
        "@typescript-eslint/unbound-method": "off",
      },
    },
  );
}
