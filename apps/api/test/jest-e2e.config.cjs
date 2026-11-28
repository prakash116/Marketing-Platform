/**
 * e2e tests: real Postgres (aurevia_test), Redis (db 1) and MinIO from `docker compose up -d`.
 * Global setup resets the test database before the run.
 * @type {import("jest").Config}
 */
module.exports = {
  testEnvironment: "node",
  rootDir: "..",
  roots: ["<rootDir>/test"],
  testRegex: "\\.e2e-spec\\.ts$",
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
  globalSetup: "<rootDir>/test/global-setup.ts",
  setupFiles: ["<rootDir>/test/setup-env.ts"],
  testTimeout: 30_000,
};
