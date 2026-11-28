import { type NestExpressApplication } from "@nestjs/platform-express";
import request from "supertest";
import { createTestApp } from "./utils/create-test-app";
import { TestController } from "./utils/test.controller";

describe("Validation, body limit & auth guard (e2e)", () => {
  let app: NestExpressApplication;

  beforeAll(async () => {
    app = await createTestApp({ controllers: [TestController] });
  });

  afterAll(async () => {
    await app.close();
  });

  it("accepts a valid body", async () => {
    const body = { phone: "+919876543210", email: "a@b.in", age: 21 };
    const res = await request(app.getHttpServer())
      .post("/api/v1/__test/validate")
      .send(body)
      .expect(201);
    expect(res.body).toEqual({ success: true, data: body });
  });

  it("returns 422 with field details on Zod validation errors", async () => {
    const res = await request(app.getHttpServer())
      .post("/api/v1/__test/validate")
      .send({ phone: "12345", email: "not-an-email", age: 12 })
      .expect(422);

    expect(res.body.success).toBe(false);
    expect(res.body.error).toMatchObject({
      code: "VALIDATION_ERROR",
      message: "Validation failed",
      requestId: expect.any(String),
    });
    const paths = (res.body.error.details as { path: string }[]).map((d) => d.path).sort();
    expect(paths).toEqual(["age", "email", "phone"]);
    expect(res.body.error.details[0]).toEqual({
      path: expect.any(String),
      message: expect.any(String),
      code: expect.any(String),
    });
  });

  it("rejects bodies over 1 MB with 413", async () => {
    const res = await request(app.getHttpServer())
      .post("/api/v1/__test/validate")
      .set("content-type", "application/json")
      .send(JSON.stringify({ blob: "x".repeat(1024 * 1024 + 10) }))
      .expect(413);
    expect(res.body.error.code).toBe("PAYLOAD_TOO_LARGE");
  });

  it("rejects malformed JSON with 400", async () => {
    const res = await request(app.getHttpServer())
      .post("/api/v1/__test/validate")
      .set("content-type", "application/json")
      .send("{bad json")
      .expect(400);
    expect(res.body.error.code).toBe("BAD_REQUEST");
  });

  it("requires a Bearer token on routes that are not @Public()", async () => {
    const res = await request(app.getHttpServer()).get("/api/v1/__test/protected").expect(401);
    expect(res.body.error.code).toBe("UNAUTHORIZED");
  });
});
