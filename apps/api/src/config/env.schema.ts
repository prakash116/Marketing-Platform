import {
  createEnv,
  indianPhoneSchema,
  zBooleanString,
  zCommaList,
  zDuration,
} from "@aurevia/shared";
import { z } from "zod";

const WEAK_SECRETS = new Set(["change-me", "change-me-too", "secret"]);

/** The dev key committed in .env.example. Production must never use it. */
export const EXAMPLE_FIELD_ENCRYPTION_KEY = "N++dFWuq/2roiOu/pF1QpL/E8Bvd/J1lAkDtQd+AgwA=";

const zEncryptionKey = z
  .string()
  .refine((v) => Buffer.from(v, "base64").length === 32, "must be 32 bytes, base64-encoded");

export const envSchema = z
  .object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    PORT: z.coerce.number().int().positive().default(4000),
    APP_URL: z.url(),
    API_URL: z.url(),
    CORS_ORIGINS: zCommaList,
    /** Defaults to on outside production, off in production. */
    SWAGGER_ENABLED: zBooleanString.optional(),
    /** Basic-auth credentials for /docs. Required whenever Swagger is on outside development. */
    SWAGGER_USER: z.string().min(1).default("aurevia"),
    SWAGGER_PASSWORD: z.string().min(12).optional(),
    /**
     * Number of proxy hops to trust for X-Forwarded-For. 0 means "trust nobody",
     * so req.ip is the socket address. Behind one nginx this must be 1: any
     * higher and a client could spoof its own IP by sending its own XFF header,
     * which would let it evade every per-IP rate limit.
     */
    TRUST_PROXY: z.coerce.number().int().min(0).default(0),
    /** Gates the dependency detail of /health/ready. Unset means never expose it. */
    HEALTH_INTERNAL_TOKEN: z.string().min(16).optional(),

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
    /** Where "Book a demo" requests are mailed. Defaults to MAIL_FROM's address. */
    LEADS_INBOX: z.email().optional(),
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
    /** `static`: fixed code for OTP_TEST_PHONES only (dev/test). `msg91`: real SMS. */
    OTP_PROVIDER: z.enum(["static", "msg91"]).default("static"),
    OTP_STATIC_CODE: z
      .string()
      .regex(/^\d{6}$/, "must be 6 digits")
      .optional(),
    OTP_TEST_PHONES: zCommaList.pipe(z.array(indianPhoneSchema)).default([]),
    /** CI/e2e only: skip OTP cooldown/hourly/wrong-attempt limits and route throttling.
     *  Refused in production. */
    OTP_DISABLE_RATE_LIMITS: zBooleanString.default(false),
    MSG91_AUTH_KEY: z.string().optional(),
    MSG91_TEMPLATE_ID: z.string().optional(),
    MSG91_BASE_URL: z.url().default("https://control.msg91.com"),

    /** AES-256-GCM key for sensitive columns (PAN). 32 bytes, base64. */
    FIELD_ENCRYPTION_KEY: zEncryptionKey,

    /** The company's own UPI handle a business pays into. Shown on the payment page as a
     *  QR/link; there is no payment gateway in this build (see docs/creator-dashboard-audit.md). */
    COMPANY_UPI_ID: z.string().min(3).default("aurevia@upi"),
    COMPANY_UPI_NAME: z.string().min(1).default("Aurevia"),
    COMPANY_STATE: z.string().min(1).default("Karnataka"),
    COMPANY_LEGAL_NAME: z.string().min(1).default("Aurevia Platforms Pvt Ltd"),
    COMPANY_GSTIN: z.string().optional(),
    COMPANY_ADDRESS: z.string().optional(),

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
    if (env.OTP_PROVIDER === "static") {
      if (!env.OTP_STATIC_CODE) {
        ctx.addIssue({
          code: "custom",
          path: ["OTP_STATIC_CODE"],
          message: "required when OTP_PROVIDER=static",
        });
      }
      if (env.NODE_ENV === "production") {
        ctx.addIssue({
          code: "custom",
          path: ["OTP_PROVIDER"],
          message: "OTP_PROVIDER=static is not allowed in production (use msg91)",
        });
      }
    }
    if (env.OTP_DISABLE_RATE_LIMITS && env.NODE_ENV === "production") {
      ctx.addIssue({
        code: "custom",
        path: ["OTP_DISABLE_RATE_LIMITS"],
        message: "rate limits cannot be disabled in production",
      });
    }
    if (env.OTP_PROVIDER === "msg91") {
      for (const key of ["MSG91_AUTH_KEY", "MSG91_TEMPLATE_ID"] as const) {
        if (!env[key]) {
          ctx.addIssue({
            code: "custom",
            path: [key],
            message: "required when OTP_PROVIDER=msg91",
          });
        }
      }
    }
    if (
      env.NODE_ENV === "production" &&
      env.FIELD_ENCRYPTION_KEY === EXAMPLE_FIELD_ENCRYPTION_KEY
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["FIELD_ENCRYPTION_KEY"],
        message: "the .env.example key must not be used in production",
      });
    }
    // A wildcard origin with credentials:true lets any site read authenticated
    // responses. Refuse it everywhere, not only in production: a staging box
    // with "*" is just as readable by an attacker's page.
    if (env.CORS_ORIGINS.includes("*")) {
      ctx.addIssue({
        code: "custom",
        path: ["CORS_ORIGINS"],
        message: 'must list explicit origins; "*" is never allowed with credentials',
      });
    }
    // Swagger documents every route, schema and error code, so a deployed
    // instance must sit behind basic auth. Only NODE_ENV=production is a
    // deployed instance: staging runs with NODE_ENV=production too, while
    // "development" and "test" are a laptop and a CI test runner, where the
    // docs are not reachable from anywhere and a password would only be a
    // fixture every test has to carry.
    const swaggerOn = env.SWAGGER_ENABLED ?? env.NODE_ENV !== "production";
    if (swaggerOn && env.NODE_ENV === "production" && !env.SWAGGER_PASSWORD) {
      ctx.addIssue({
        code: "custom",
        path: ["SWAGGER_PASSWORD"],
        message: "required when SWAGGER_ENABLED=true outside development (12+ chars)",
      });
    }
    // Behind a proxy the real client IP only arrives in X-Forwarded-For, and
    // with TRUST_PROXY=0 Express ignores it, so every request would be rate
    // limited as though it came from nginx itself.
    if (env.NODE_ENV === "production" && env.TRUST_PROXY === 0) {
      ctx.addIssue({
        code: "custom",
        path: ["TRUST_PROXY"],
        message:
          "must be the number of proxy hops (nginx => 1) in production, or rate limits see only the proxy IP",
      });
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
