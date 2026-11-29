import "server-only";

import { z } from "zod";

/**
 * Server-only environment variables.
 *
 * `server-only` makes importing this from a Client Component a build error, so a
 * secret cannot reach the browser by accident. Keep every non-public value here
 * and never add a `NEXT_PUBLIC_` name to this schema.
 */
const serverEnvSchema = z.object({
  /**
   * Origin the route handlers call. Defaults to the public API URL, but can point
   * at an internal address (service DNS, VPC endpoint) that the browser cannot reach.
   */
  API_INTERNAL_URL: z
    .url({ error: "must be an absolute URL, e.g. http://api:4000" })
    .default(process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000"),

  /** Domain for the auth cookies. Unset means host-only, which is the safer default. */
  AUTH_COOKIE_DOMAIN: z.string().min(1).optional(),

  /** Sentry source-map upload. Only read by the build, never at runtime. */
  SENTRY_ORG: z.string().min(1).optional(),
  SENTRY_PROJECT: z.string().min(1).optional(),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

/** Same reason as in env.ts: an empty string is not an unset variable to Zod. */
function omitBlank(source: Record<string, string | undefined>): Record<string, string> {
  return Object.fromEntries(
    Object.entries(source).filter(([, value]) => value !== undefined && value !== ""),
  ) as Record<string, string>;
}

function loadServerEnv(): ServerEnv {
  const parsed = serverEnvSchema.safeParse(
    omitBlank({
      API_INTERNAL_URL: process.env.API_INTERNAL_URL,
      AUTH_COOKIE_DOMAIN: process.env.AUTH_COOKIE_DOMAIN,
      SENTRY_ORG: process.env.SENTRY_ORG,
      SENTRY_PROJECT: process.env.SENTRY_PROJECT,
    }),
  );

  if (!parsed.success) {
    const lines = parsed.error.issues.map(
      (issue) => `  - ${issue.path.join(".") || "(root)"}: ${issue.message}`,
    );
    throw new Error(["Invalid server environment variables:", ...lines].join("\n"));
  }

  return parsed.data;
}

export const serverEnv: ServerEnv = loadServerEnv();
