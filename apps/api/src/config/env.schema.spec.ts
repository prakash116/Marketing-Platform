import { EnvValidationError } from "@aurevia/shared";
import { EXAMPLE_FIELD_ENCRYPTION_KEY, validateEnv } from "./env.schema";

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
  OTP_STATIC_CODE: "123456",
  OTP_TEST_PHONES: "+919999999991,+919999999992",
  FIELD_ENCRYPTION_KEY: Buffer.alloc(32, 7).toString("base64"),
};

const strongProd = {
  ...valid,
  NODE_ENV: "production",
  JWT_ACCESS_SECRET: "a".repeat(40),
  JWT_REFRESH_SECRET: "b".repeat(40),
  MAIL_TRANSPORT: "ses",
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

  describe("OTP provider", () => {
    it("parses test phones and requires a static code", () => {
      expect(validateEnv(valid).OTP_TEST_PHONES).toEqual(["+919999999991", "+919999999992"]);
      const { OTP_STATIC_CODE: _omit, ...rest } = valid;
      expect(() => validateEnv(rest)).toThrow(/OTP_STATIC_CODE/);
      expect(() => validateEnv({ ...valid, OTP_TEST_PHONES: "12345" })).toThrow(/OTP_TEST_PHONES/);
    });

    it("boot guard: refuses OTP_PROVIDER=static in production", () => {
      expect(() => validateEnv({ ...strongProd, OTP_PROVIDER: "static" })).toThrow(
        /OTP_PROVIDER=static is not allowed in production/,
      );
    });

    it("msg91 needs its keys, and then production boots", () => {
      expect(() => validateEnv({ ...strongProd, OTP_PROVIDER: "msg91" })).toThrow(/MSG91_AUTH_KEY/);
      expect(
        validateEnv({
          ...strongProd,
          OTP_PROVIDER: "msg91",
          MSG91_AUTH_KEY: "k",
          MSG91_TEMPLATE_ID: "t",
        }).OTP_PROVIDER,
      ).toBe("msg91");
    });
  });

  it("FIELD_ENCRYPTION_KEY must be 32 bytes and not the example key in production", () => {
    expect(() => validateEnv({ ...valid, FIELD_ENCRYPTION_KEY: "c2hvcnQ=" })).toThrow(
      /FIELD_ENCRYPTION_KEY/,
    );
    expect(() =>
      validateEnv({
        ...strongProd,
        OTP_PROVIDER: "msg91",
        MSG91_AUTH_KEY: "k",
        MSG91_TEMPLATE_ID: "t",
        FIELD_ENCRYPTION_KEY: EXAMPLE_FIELD_ENCRYPTION_KEY,
      }),
    ).toThrow(/must not be used in production/);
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
