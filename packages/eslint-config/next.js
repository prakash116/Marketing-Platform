import nextVitals from "eslint-config-next/core-web-vitals";
import prettier from "eslint-config-prettier/flat";
import jsxA11y from "eslint-plugin-jsx-a11y";
import tseslint from "typescript-eslint";

// eslint-config-next already registers the `jsx-a11y` and `import` plugins.
// Re-registering either is a hard ESLint error ("Cannot redefine plugin"), so we
// take jsx-a11y's recommended *rules* and leave plugin registration to Next.
const { plugins: _a11yPlugins, ...a11yRecommended } = jsxA11y.flatConfigs.recommended;

/**
 * Scoped to files that can contain JSX. Without `files` this object would apply to
 * every file, including plain .cjs/.mjs config files that eslint-config-next
 * does not match -- and because the plugin is registered by *its* config
 * objects, ESLint would fail with "could not find plugin jsx-a11y" there.
 */
const jsxA11yRecommended = { files: ["**/*.jsx", "**/*.tsx"], ...a11yRecommended };

/**
 * Next.js App Router flavour.
 *
 * `eslint-config-next/core-web-vitals` already wires the react, react-hooks and
 * @next/next plugins; this adds type-aware typescript-eslint (strict), explicit
 * jsx-a11y, import ordering and the project's security rules on top.
 *
 * @param {{ tsconfigRootDir: string }} options
 */
export function next({ tsconfigRootDir }) {
  return tseslint.config(
    {
      ignores: [
        ".next/**",
        "out/**",
        "build/**",
        "dist/**",
        "coverage/**",
        "playwright-report/**",
        "test-results/**",
        "next-env.d.ts",
      ],
    },
    ...nextVitals,
    ...tseslint.configs.strictTypeChecked,
    jsxA11yRecommended,
    {
      /*
       * Same glob eslint-config-next uses to register the react, react-hooks,
       * @next/next and import plugins (note: NOT .cjs). Rules referencing those
       * plugins must be scoped identically, or ESLint errors with "could not
       * find plugin react" the moment the project gains, say, a .cjs config file.
       */
      files: ["**/*.{js,jsx,mjs,ts,tsx,mts,cts}"],
      languageOptions: {
        parserOptions: { projectService: true, tsconfigRootDir },
      },
      settings: {
        "import/resolver": {
          typescript: { alwaysTryTypes: true, project: tsconfigRootDir },
        },
      },
      rules: {
        // --- security ---
        // Raw HTML injection is forbidden; sanitise server-side or render as text.
        "react/no-danger": "error",
        "react/jsx-no-target-blank": [
          "error",
          { allowReferrer: false, enforceDynamicLinks: "always" },
        ],
        "react/jsx-no-script-url": "error",
        "no-eval": "error",
        "no-implied-eval": "error",
        "no-script-url": "error",

        // --- correctness ---
        eqeqeq: ["error", "always", { null: "ignore" }],

        // strictTypeChecked tuned for idiomatic React. Each of these keeps the
        // rule where it finds bugs and silences it where it only finds style:
        // numbers interpolated into className/aria strings are safe...
        "@typescript-eslint/restrict-template-expressions": ["error", { allowNumber: true }],
        // ...`onClick={() => setOpen(false)}` is the normal React idiom...
        "@typescript-eslint/no-confusing-void-expression": [
          "error",
          { ignoreArrowShorthand: true },
        ],
        // ...react-hook-form's `onSubmit={handleSubmit(fn)}` returns a promise by design,
        // but a promise returned from a non-attribute position is still a bug...
        "@typescript-eslint/no-misused-promises": [
          "error",
          { checksVoidReturn: { attributes: false } },
        ],
        // ...and an async function with no await is how a data accessor keeps a
        // Promise-shaped signature while its body is still local mock data.
        "@typescript-eslint/require-await": "off",
        "no-console": ["warn", { allow: ["warn", "error"] }],
        "@typescript-eslint/no-explicit-any": "error",
        "@typescript-eslint/consistent-type-imports": [
          "error",
          { prefer: "type-imports", fixStyle: "inline-type-imports" },
        ],
        "@typescript-eslint/no-unused-vars": [
          "error",
          {
            argsIgnorePattern: "^_",
            varsIgnorePattern: "^_",
            caughtErrorsIgnorePattern: "^_",
            destructuredArrayIgnorePattern: "^_",
          },
        ],

        // --- imports ---
        "import/no-cycle": "error",
        "import/no-duplicates": "error",
        "import/order": [
          "error",
          {
            groups: [
              "builtin",
              "external",
              "internal",
              "parent",
              "sibling",
              "index",
              "object",
              "type",
            ],
            pathGroups: [{ pattern: "@/**", group: "internal", position: "before" }],
            "newlines-between": "always",
            alphabetize: { order: "asc", caseInsensitive: true },
          },
        ],
      },
    },
    // Tests may lean on loose typing from testing libraries.
    {
      files: ["**/*.test.{ts,tsx}", "**/*.spec.{ts,tsx}", "e2e/**/*.ts", "vitest.setup.ts"],
      rules: {
        "@typescript-eslint/no-unsafe-assignment": "off",
        "@typescript-eslint/no-unsafe-member-access": "off",
        "@typescript-eslint/no-unsafe-argument": "off",
        "@typescript-eslint/no-unsafe-call": "off",
        "@typescript-eslint/no-non-null-assertion": "off",
        "@typescript-eslint/unbound-method": "off",
        "no-console": "off",
        // A test for URL sanitising has to name the dangerous schemes it rejects.
        "no-script-url": "off",
      },
    },
    // Plain-JS config and script files are not in the app's TS project, so
    // type-aware linting cannot run on them at all.
    {
      files: ["**/*.{js,mjs,cjs}"],
      extends: [tseslint.configs.disableTypeChecked],
      rules: {
        "no-console": "off",
      },
    },
    {
      files: ["*.config.{ts,mts}", "scripts/**/*.ts"],
      rules: {
        "no-console": "off",
        "@typescript-eslint/no-unsafe-assignment": "off",
      },
    },
    // Formatting is Prettier's job. Must stay last.
    prettier,
  );
}
