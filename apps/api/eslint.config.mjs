import { nest } from "@aurevia/eslint-config/nest";

export default [
  { ignores: ["jest.config.cjs", "test/jest-e2e.config.cjs"] },
  ...nest({ tsconfigRootDir: import.meta.dirname }),
];
