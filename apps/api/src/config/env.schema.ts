import { createEnv, zBooleanString, zCommaList, zDuration } from "@aurevia/shared";
import { z } from "zod";

const WEAK_SECRETS = new Set(["change-me", "change-me-too", "secret"]);

export const envSchema = z
  .object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    PORT: z.coerce.number().int().positive().default(4000),
    APP_URL: z.url(),
    API_URL: z.url(),
    CORS_ORIGINS: zCommaList,
    /** Defaults to on outside production, off in production. */
    SWAGGER_ENABLED: zBooleanString.optional(),
    TRUST_PROXY: z.coerce.number().int().min(0).default(0),

    DATABASE_URL: z.string().regex(/^postgres(ql)?:\/\//, "must be a postgresql:// URL"),
    REDIS_URL: z.string().regex(/^rediss?:\/\//, "must be a redis:// or rediss:// URL"),

    AWS_REGION: z.string().min(1).default("ap-south-1"),
    S3_BUCKET_MEDIA: z.string().min(3),
    /** Only for MinIO/local. Leave empty in production to use real S3. */
    S3_ENDPOINT: z.url().optional(),
    S3_FORCE_PATH_STYLE: zBooleanString.default(false),
    /** Leave empty in production: credentials come from the EC2 instance role. */
    S3_ACCESS_KEY_ID: z.string().optional(),
    S3_SECRET_ACCESS_KEY: z.string().optional(),
    MEDIA_CDN_URL: z.url(),

    MAIL_FROM: z.string().min(3),
    MAIL_TRANSPORT: z.enum(["smtp", "ses"]).optional(),
    SMTP_HOST: z.string().optional(),
    SMTP_PORT: z.coerce.number().int().positive().default(1025),
    SMTP_SECURE: zBooleanString.default(false),
    SMTP_USER: z.string().optional(),
    SMTP_PASS: z.string().optional(),

    JWT_ACCESS_SECRET: z.string().min(1),
    JWT_ACCESS_TTL: zDuration.default("15m"),
    JWT_REFRESH_SECRET: z.string().min(1),
    JWT_REFRESH_TTL: zDuration.default("30d"),
    OTP_PROVIDER: z.enum(["msg91"]).default("msg91"),
    MSG91_AUTH_KEY: z.string().optional(),
    MSG91_TEMPLATE_ID: z.string().optional(),

    SENTRY_DSN: z.url().optional(),
    LOG_LEVEL: z
      .enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"])
      .default("info"),

    THROTTLE_TTL_SECONDS: z.coerce.number().int().positive().default(60),
    THROTTLE_LIMIT: z.coerce.number().int().positive().default(100),
    REQUEST_TIMEOUT_MS: z.coerce.number().int().positive().default(15_000),
  })
  .superRefine((env, ctx) => {
    if (env.S3_ACCESS_KEY_ID && !env.S3_SECRET_ACCESS_KEY) {
      ctx.addIssue({
        code: "custom",
        path: ["S3_SECRET_ACCESS_KEY"],
        message: "required when S3_ACCESS_KEY_ID is set",
      });
    }
    const mailTransport = env.MAIL_TRANSPORT ?? (env.NODE_ENV === "production" ? "ses" : "smtp");
    if (mailTransport === "smtp" && !env.SMTP_HOST) {
      ctx.addIssue({ code: "custom", path: ["SMTP_HOST"], message: "required for SMTP mail" });
    }
    if (env.NODE_ENV === "production") {
      for (const key of ["JWT_ACCESS_SECRET", "JWT_REFRESH_SECRET"] as const) {
        if (env[key].length < 32 || WEAK_SECRETS.has(env[key])) {
          ctx.addIssue({
            code: "custom",
            path: [key],
            message: "must be a strong secret (32+ chars) in production",
          });
        }
      }
    }
  });

export type Env = z.infer<typeof envSchema>;

/** Validate env vars. Throws `EnvValidationError` (listing every problem) on failure. */
export function validateEnv(source: Record<string, string | undefined> = process.env): Env {
  return createEnv(envSchema, source);
}
