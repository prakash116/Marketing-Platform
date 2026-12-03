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
  // Production always runs behind nginx, and the boot guard requires it to be
  // declared so per-IP rate limits see the client rather than the proxy.
  TRUST_PROXY: "1",
};

/** strongProd still defaults to OTP_PROVIDER=static, which production refuses. */
const prodOk = {
  ...strongProd,
  OTP_PROVIDER: "msg91",
  MSG91_AUTH_KEY: "k",
  MSG91_TEMPLATE_ID: "t",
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

    it("OTP_DISABLE_RATE_LIMITS is off by default and refused in production", () => {
      expect(validateEnv(valid).OTP_DISABLE_RATE_LIMITS).toBe(false);
      expect(
        validateEnv({ ...valid, OTP_DISABLE_RATE_LIMITS: "true" }).OTP_DISABLE_RATE_LIMITS,
      ).toBe(true);
      expect(() =>
        validateEnv({
          ...strongProd,
          OTP_PROVIDER: "msg91",
          MSG91_AUTH_KEY: "k",
          MSG91_TEMPLATE_ID: "t",
          OTP_DISABLE_RATE_LIMITS: "true",
        }),
      ).toThrow(/rate limits cannot be disabled in production/);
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

  describe("boot guards added for the monorepo hardening", () => {
    it("refuses a wildcard CORS origin in every environment", () => {
      expect(() => validateEnv({ ...valid, CORS_ORIGINS: "*" })).toThrow(/CORS_ORIGINS/);
      expect(() => validateEnv({ ...prodOk, CORS_ORIGINS: "*" })).toThrow(/never allowed/);
      // A wildcard hidden in a longer list must be caught too.
      expect(() => validateEnv({ ...valid, CORS_ORIGINS: "http://localhost:3000,*" })).toThrow(
        /CORS_ORIGINS/,
      );
    });

    it("requires SWAGGER_PASSWORD only when Swagger is on in production", () => {
      expect(() => validateEnv({ ...prodOk, SWAGGER_ENABLED: "true" })).toThrow(/SWAGGER_PASSWORD/);
      // Swagger off in production needs no password.
      expect(() => validateEnv({ ...prodOk, SWAGGER_ENABLED: "false" })).not.toThrow();
      expect(
        validateEnv({
          ...prodOk,
          SWAGGER_ENABLED: "true",
          SWAGGER_PASSWORD: "a-long-enough-password",
        }).SWAGGER_PASSWORD,
      ).toBe("a-long-enough-password");
      // A laptop and a CI runner may serve the docs openly: neither is reachable.
      expect(() => validateEnv({ ...valid, SWAGGER_ENABLED: "true" })).not.toThrow();
      expect(() =>
        validateEnv({ ...valid, NODE_ENV: "test", SWAGGER_ENABLED: "true" }),
      ).not.toThrow();
      // A short password is not a password.
      expect(() =>
        validateEnv({ ...prodOk, SWAGGER_ENABLED: "true", SWAGGER_PASSWORD: "short" }),
      ).toThrow(/SWAGGER_PASSWORD/);
    });

    it("requires TRUST_PROXY to be set in production", () => {
      const { TRUST_PROXY: _omit, ...noProxy } = prodOk;
      expect(() => validateEnv(noProxy)).toThrow(/TRUST_PROXY/);
      expect(validateEnv({ ...prodOk, TRUST_PROXY: "1" }).TRUST_PROXY).toBe(1);
      // Outside production the default of 0 is fine: there is no proxy.
      expect(validateEnv(valid).TRUST_PROXY).toBe(0);
    });

    it("rejects a HEALTH_INTERNAL_TOKEN too short to be a secret", () => {
      expect(() => validateEnv({ ...valid, HEALTH_INTERNAL_TOKEN: "tiny" })).toThrow(
        /HEALTH_INTERNAL_TOKEN/,
      );
      expect(validateEnv({ ...valid, HEALTH_INTERNAL_TOKEN: "x".repeat(32) })).toBeTruthy();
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
