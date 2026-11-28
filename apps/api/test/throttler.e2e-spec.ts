import { type NestExpressApplication } from "@nestjs/platform-express";
import request from "supertest";
import { createTestApp } from "./utils/create-test-app";
import { TestController } from "./utils/test.controller";

const LIMIT = 3;

describe("Throttler (e2e)", () => {
  let app: NestExpressApplication;
  const previous = process.env.THROTTLE_LIMIT;

  beforeAll(async () => {
    process.env.THROTTLE_LIMIT = String(LIMIT);
    app = await createTestApp({ controllers: [TestController] });
  });

  afterAll(async () => {
    await app.close();
    process.env.THROTTLE_LIMIT = previous;
  });

  it(`returns 429 after ${LIMIT} requests per window (Redis-backed)`, async () => {
    const server = app.getHttpServer();
    for (let i = 0; i < LIMIT; i++) {
      await request(server).get("/api/v1/__test/throttle").expect(200);
    }
    const res = await request(server).get("/api/v1/__test/throttle").expect(429);
    expect(res.body).toEqual({
      success: false,
      error: {
        code: "TOO_MANY_REQUESTS",
        message: expect.any(String),
        requestId: expect.any(String),
      },
    });
    expect(res.headers["retry-after"]).toBeDefined();
  });

  it("does not throttle health checks", async () => {
    const server = app.getHttpServer();
    for (let i = 0; i < LIMIT + 2; i++) {
      await request(server).get("/api/v1/health").expect(200);
    }
  });
});
