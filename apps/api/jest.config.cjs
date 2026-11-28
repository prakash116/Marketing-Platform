/**
 * Unit tests: fast, no external services. `@aurevia/shared` is mapped to its source so
 * tests do not depend on a prior build of the shared package.
 * @type {import("jest").Config}
 */
module.exports = {
  testEnvironment: "node",
  rootDir: ".",
  roots: ["<rootDir>/src"],
  testRegex: "\\.spec\\.ts$",
  moduleFileExtensions: ["ts", "js", "json"],
  transform: {
    "^.+\\.ts$": [
      "ts-jest",
      { tsconfig: { module: "commonjs", moduleResolution: "node", isolatedModules: true } },
    ],
  },
  moduleNameMapper: {
    "^@aurevia/shared$": "<rootDir>/../../packages/shared/src/index.ts",
  },
  collectCoverageFrom: ["src/**/*.ts", "!src/main.ts", "!src/**/*.module.ts"],
};
