import { z } from "zod";

/**
 * Public, build-time environment variables.
 *
 * Only `NEXT_PUBLIC_*` variables live here: Next.js inlines them into the client
 * bundle at build time, so they must be referenced as literal `process.env.X`
 * (never via dynamic access). This module is imported from `next.config.ts` so
 * a missing or malformed variable fails the build instead of a page at runtime.
 *
 * Anything secret belongs in `server-env.ts`, which is never imported by client
 * code. If a value is in this file, treat it as public: it ships to the browser.
 */
const envSchema = z.object({
  NEXT_PUBLIC_APP_URL: z.url({ error: "must be an absolute URL, e.g. https://app.example.com" }),
  NEXT_PUBLIC_API_URL: z.url({ error: "must be an absolute URL, e.g. https://api.example.com" }),
  NEXT_PUBLIC_APP_ENV: z.enum(["development", "staging", "production"]),

  /** Origin that serves processed media. Allow-listed in `img-src` and `next/image`. */
  NEXT_PUBLIC_MEDIA_CDN_URL: z
    .url({ error: "must be an absolute URL, e.g. https://cdn.example.com" })
    .optional(),

  /** Browser error reporting. Sentry stays switched off entirely when unset. */
  NEXT_PUBLIC_SENTRY_DSN: z.url({ error: "must be a Sentry DSN URL" }).optional(),

  /** Product analytics. PostHog stays switched off entirely when unset. */
  NEXT_PUBLIC_POSTHOG_KEY: z.string().min(1).optional(),
  NEXT_PUBLIC_POSTHOG_HOST: z
    .url({ error: "must be an absolute URL, e.g. https://eu.i.posthog.com" })
    .default("https://us.i.posthog.com"),

  /** Business WhatsApp number in international digits (no +), for wa.me links. Hidden when unset. */
  NEXT_PUBLIC_WHATSAPP_NUMBER: z
    .string()
    .regex(/^\d{10,15}$/, { error: "must be 10–15 digits, e.g. 919876543210" })
    .optional(),

  /** Set only by the GitHub Pages preview build. */
  NEXT_PUBLIC_BASE_PATH: z.string().optional(),
});

export type Env = z.infer<typeof envSchema>;

/**
 * An unset variable reaches us as an empty string surprisingly often, and `""`
 * is not the same as absent to Zod: `.optional()` rejects it and `.default()`
 * never fires. Docker is the common case — `ENV FOO=${FOO}` with no
 * `--build-arg FOO` bakes in `FOO=""`, which made the web image fail to build
 * whenever the optional Sentry and PostHog variables were not supplied.
 *
 * Mirrors `createEnv` in @aurevia/shared, kept inline so this module stays
 * dependency-free and can be imported from next.config.ts.
 */
function omitBlank(source: Record<string, string | undefined>): Record<string, string> {
  return Object.fromEntries(
    Object.entries(source).filter(([, value]) => value !== undefined && value !== ""),
  ) as Record<string, string>;
}

function loadEnv(): Env {
  const parsed = envSchema.safeParse(
    omitBlank({
      NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
      NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL,
      NEXT_PUBLIC_APP_ENV: process.env.NEXT_PUBLIC_APP_ENV,
      NEXT_PUBLIC_MEDIA_CDN_URL: process.env.NEXT_PUBLIC_MEDIA_CDN_URL,
      NEXT_PUBLIC_SENTRY_DSN: process.env.NEXT_PUBLIC_SENTRY_DSN,
      NEXT_PUBLIC_POSTHOG_KEY: process.env.NEXT_PUBLIC_POSTHOG_KEY,
      NEXT_PUBLIC_POSTHOG_HOST: process.env.NEXT_PUBLIC_POSTHOG_HOST,
      NEXT_PUBLIC_WHATSAPP_NUMBER: process.env.NEXT_PUBLIC_WHATSAPP_NUMBER,
      NEXT_PUBLIC_BASE_PATH: process.env.NEXT_PUBLIC_BASE_PATH,
    }),
  );

  if (!parsed.success) {
    const lines = parsed.error.issues.map(
      (issue) => `  - ${issue.path.join(".") || "(root)"}: ${issue.message}`,
    );
    throw new Error(
      [
        "Invalid environment variables. Copy .env.example to .env.local and fill in:",
        ...lines,
      ].join("\n"),
    );
  }

  return parsed.data;
}

export const env: Env = loadEnv();

export const isProd = env.NEXT_PUBLIC_APP_ENV === "production";
export const isDev = env.NEXT_PUBLIC_APP_ENV === "development";

/** Feature switches: a missing key disables the integration rather than half-enabling it. */
export const isSentryEnabled = Boolean(env.NEXT_PUBLIC_SENTRY_DSN);
export const isAnalyticsEnabled = Boolean(env.NEXT_PUBLIC_POSTHOG_KEY);
