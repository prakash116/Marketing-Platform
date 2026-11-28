import { EnvValidationError } from "@aurevia/shared";
import { validateEnv } from "./env.schema";

const valid = {
  NODE_ENV: "development",
  APP_URL: "http://localhost:3000",
  API_URL: "http://localhost:4000",
  CORS_ORIGINS: "http://localhost:3000, http://localhost:3001",
  DATABASE_URL: "postgresql://aurevia:aurevia@localhost:5432/aurevia",
  REDIS_URL: "redis://:aurevia@localhost:6379",
  S3_BUCKET_MEDIA: "aurevia-media-dev",
  MEDIA_CDN_URL: "http://localhost:9000/aurevia-media-dev",
  MAIL_FROM: "Aurevia <no-reply@example.com>",
  SMTP_HOST: "localhost",
  JWT_ACCESS_SECRET: "change-me",
  JWT_REFRESH_SECRET: "change-me-too",
};

describe("validateEnv", () => {
  it("accepts a valid env and applies defaults", () => {
    const env = validateEnv(valid);
    expect(env.PORT).toBe(4000);
    expect(env.CORS_ORIGINS).toEqual(["http://localhost:3000", "http://localhost:3001"]);
    expect(env.THROTTLE_LIMIT).toBe(100);
    expect(env.JWT_ACCESS_TTL).toBe("15m");
  });

  it("fails fast when DATABASE_URL is missing", () => {
    const { DATABASE_URL: _omit, ...rest } = valid;
    expect(() => validateEnv(rest)).toThrow(EnvValidationError);
    expect(() => validateEnv(rest)).toThrow(/DATABASE_URL/);
  });

  it("rejects weak JWT secrets in production", () => {
    expect(() => validateEnv({ ...valid, NODE_ENV: "production" })).toThrow(/JWT_ACCESS_SECRET/);
  });

  it("requires SMTP_HOST when mail goes through SMTP", () => {
    const { SMTP_HOST: _omit, ...rest } = valid;
    expect(() => validateEnv(rest)).toThrow(/SMTP_HOST/);
    expect(() => validateEnv({ ...rest, MAIL_TRANSPORT: "ses" })).not.toThrow();
  });
});
