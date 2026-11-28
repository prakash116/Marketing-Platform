import { z } from "zod";
import { createEnv, EnvValidationError, zBooleanString, zCommaList } from "./env";

const schema = z.object({
  DATABASE_URL: z.url(),
  PORT: z.coerce.number().default(4000),
  FLAG: zBooleanString.default(false),
  LIST: zCommaList.optional(),
});

describe("createEnv", () => {
  it("parses and coerces values", () => {
    const env = createEnv(schema, {
      DATABASE_URL: "postgresql://x@y/z",
      FLAG: "true",
      LIST: "a, b,,",
    });
    expect(env).toEqual({
      DATABASE_URL: "postgresql://x@y/z",
      PORT: 4000,
      FLAG: true,
      LIST: ["a", "b"],
    });
  });

  it("treats empty strings as missing and lists every problem", () => {
    let error: unknown;
    try {
      createEnv(schema, { DATABASE_URL: "", PORT: "abc" });
    } catch (e) {
      error = e;
    }
    expect(error).toBeInstanceOf(EnvValidationError);
    const issues = (error as EnvValidationError).issues.join("\n");
    expect(issues).toContain("DATABASE_URL");
    expect(issues).toContain("PORT");
  });
});
