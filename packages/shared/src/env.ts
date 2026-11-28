import { z } from "zod";

export class EnvValidationError extends Error {
  constructor(public readonly issues: string[]) {
    super(`Invalid environment variables:\n${issues.map((i) => `  - ${i}`).join("\n")}`);
    this.name = "EnvValidationError";
  }
}

/**
 * Parse and validate environment variables against a Zod object schema.
 * Throws `EnvValidationError` listing every missing/invalid variable.
 * Empty strings are treated as "not set" so optional vars can be left blank in .env files.
 */
export function createEnv<T extends z.ZodObject>(
  schema: T,
  source: Record<string, string | undefined> = process.env,
): z.infer<T> {
  const cleaned = Object.fromEntries(
    Object.entries(source).filter(([, v]) => v !== undefined && v !== ""),
  );
  const result = schema.safeParse(cleaned);
  if (!result.success) {
    throw new EnvValidationError(
      result.error.issues.map((issue) => `${issue.path.join(".") || "(root)"}: ${issue.message}`),
    );
  }
  return result.data;
}

/** "true"/"false"/"1"/"0" → boolean. */
export const zBooleanString = z
  .enum(["true", "false", "1", "0"])
  .transform((v) => v === "true" || v === "1");

/** Comma-separated list → trimmed string array. */
export const zCommaList = z.string().transform((v) =>
  v
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean),
);

/** Durations such as `15m`, `30d`, `10s`, `2h`. */
export const zDuration = z.string().regex(/^\d+[smhd]$/, "must look like 15m, 30d, 10s or 2h");
