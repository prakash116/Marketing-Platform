import { type NestExpressApplication } from "@nestjs/platform-express";
import request from "supertest";
import { createTestApp } from "./utils/create-test-app";

describe("Health & error format (e2e)", () => {
  let app: NestExpressApplication;

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterAll(async () => {
    await app.close();
  });

  it("GET /api/v1/health returns 200 in the success envelope", async () => {
    const res = await request(app.getHttpServer()).get("/api/v1/health").expect(200);
    expect(res.body).toEqual({
      success: true,
      data: { status: "ok", uptimeSeconds: expect.any(Number), timestamp: expect.any(String) },
    });
    expect(res.headers["x-request-id"]).toEqual(expect.any(String));
  });

  it("GET /api/v1/health/ready reports DB, Redis and S3 status", async () => {
    const res = await request(app.getHttpServer()).get("/api/v1/health/ready");
    // In CI MinIO may not run; DB and Redis must always be up.
    const report = res.status === 200 ? res.body.data : res.body.error.details;
    expect(report.checks.database).toMatchObject({ status: "up", latencyMs: expect.any(Number) });
    expect(report.checks.redis).toMatchObject({ status: "up" });
    expect(["up", "down"]).toContain(report.checks.storage.status);

    if (report.checks.storage.status === "up") {
      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({ success: true, data: { status: "ok" } });
    } else {
      expect(res.status).toBe(503);
      expect(res.body.error.code).toBe("SERVICE_UNAVAILABLE");
    }
  });

  it("unknown route returns the standard error format with requestId", async () => {
    const res = await request(app.getHttpServer()).get("/api/v1/does-not-exist").expect(404);
    expect(res.body).toEqual({
      success: false,
      error: {
        code: "NOT_FOUND",
        message: expect.stringContaining("/api/v1/does-not-exist"),
        requestId: expect.any(String),
      },
    });
    expect(res.headers["x-request-id"]).toBe(res.body.error.requestId);
  });

  it("reuses a valid incoming x-request-id", async () => {
    const res = await request(app.getHttpServer())
      .get("/api/v1/nope")
      .set("x-request-id", "req-abc-123")
      .expect(404);
    expect(res.headers["x-request-id"]).toBe("req-abc-123");
    expect(res.body.error.requestId).toBe("req-abc-123");
  });

  it("serves Swagger at /docs (outside the API prefix)", async () => {
    await request(app.getHttpServer()).get("/docs").expect(200);
    const json = await request(app.getHttpServer()).get("/docs/json").expect(200);
    expect(json.body.paths).toHaveProperty("/api/v1/health/ready");
  });

  it("sets security headers via helmet", async () => {
    const res = await request(app.getHttpServer()).get("/api/v1/health");
    expect(res.headers["x-content-type-options"]).toBe("nosniff");
    expect(res.headers["x-powered-by"]).toBeUndefined();
  });
});
