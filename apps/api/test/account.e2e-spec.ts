import { type NestExpressApplication } from "@nestjs/platform-express";
import request from "supertest";
import { MailService, type SendMailInput } from "../src/infra/mail/mail.service";
import { PrismaService } from "../src/infra/prisma/prisma.service";
import { RedisService } from "../src/infra/redis/redis.service";
import { bearer, loginAs, resetRateLimits, testPhone } from "./utils/auth";
import { createTestApp } from "./utils/create-test-app";

/** T29: Settings → Account (name, verified email change). */
describe("Account settings (e2e)", () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;
  let token: string;
  let userId: string;
  let otherToken: string;
  const sent: SendMailInput[] = [];

  const api = () => request(app.getHttpServer());
  const lastCode = () => /\b(\d{6})\b/.exec(sent.at(-1)?.text ?? "")?.[1] ?? "";
  const clearLimits = async (id: string) => {
    await app
      .get(RedisService)
      .client.del(`email-change:cooldown:${id}`, `email-change:hour:${id}`);
  };

  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
    jest.spyOn(app.get(MailService), "send").mockImplementation((input) => {
      sent.push(input);
      return Promise.resolve({ messageId: "test" });
    });
    const login = await loginAs(app, await testPhone(app), "BUSINESS");
    token = login.accessToken;
    userId = login.userId;
    otherToken = (await loginAs(app, await testPhone(app), "CREATOR")).accessToken;
  });

  afterAll(async () => {
    await app.close();
  });

  it("updates the display name", async () => {
    const res = await api()
      .patch("/api/v1/auth/me")
      .set(bearer(token))
      .send({ name: "  Asha Rao " })
      .expect(200);
    expect(res.body.data.name).toBe("Asha Rao");
    await api().patch("/api/v1/auth/me").set(bearer(token)).send({ name: "" }).expect(422);
  });

  it("only saves a new email after the mailed code is typed back", async () => {
    const email = `owner-${Date.now()}@example.com`;
    const res = await api()
      .post("/api/v1/auth/me/email")
      .set(bearer(token))
      .send({ email: email.toUpperCase() })
      .expect(200);
    expect(res.body.data.email).toBe(email);
    expect(sent.at(-1)?.to).toBe(email);
    expect(lastCode()).toMatch(/^\d{6}$/);
    expect((await prisma.user.findUniqueOrThrow({ where: { id: userId } })).email).toBeNull();

    // Asking again inside the cooldown is refused.
    const again = await api()
      .post("/api/v1/auth/me/email")
      .set(bearer(token))
      .send({ email })
      .expect(429);
    expect(again.body.error.code).toBe("EMAIL_CODE_RATE_LIMITED");

    const wrong = lastCode() === "000000" ? "111111" : "000000";
    const bad = await api()
      .post("/api/v1/auth/me/email/verify")
      .set(bearer(token))
      .send({ code: wrong })
      .expect(400);
    expect(bad.body.error.code).toBe("EMAIL_CODE_INVALID");

    const ok = await api()
      .post("/api/v1/auth/me/email/verify")
      .set(bearer(token))
      .send({ code: lastCode() })
      .expect(200);
    expect(ok.body.data.email).toBe(email);

    // The code is single-use.
    const reused = await api()
      .post("/api/v1/auth/me/email/verify")
      .set(bearer(token))
      .send({ code: lastCode() })
      .expect(400);
    expect(reused.body.error.code).toBe("EMAIL_CODE_EXPIRED");

    await clearLimits(userId);
    const same = await api()
      .post("/api/v1/auth/me/email")
      .set(bearer(token))
      .send({ email })
      .expect(400);
    expect(same.body.error.code).toBe("EMAIL_UNCHANGED");

    // Another account cannot claim it.
    const taken = await api()
      .post("/api/v1/auth/me/email")
      .set(bearer(otherToken))
      .send({ email })
      .expect(409);
    expect(taken.body.error.code).toBe("EMAIL_TAKEN");
  });

  it("drops the pending change after too many wrong codes", async () => {
    await clearLimits(userId);
    await api()
      .post("/api/v1/auth/me/email")
      .set(bearer(token))
      .send({ email: `second-${Date.now()}@example.com` })
      .expect(200);
    const code = lastCode();
    const wrong = code === "000000" ? "111111" : "000000";
    for (let i = 0; i < 4; i += 1) {
      await api()
        .post("/api/v1/auth/me/email/verify")
        .set(bearer(token))
        .send({ code: wrong })
        .expect(400);
    }
    const last = await api()
      .post("/api/v1/auth/me/email/verify")
      .set(bearer(token))
      .send({ code: wrong })
      .expect(400);
    expect(last.body.error.code).toBe("EMAIL_CODE_EXPIRED");
    await api().post("/api/v1/auth/me/email/verify").set(bearer(token)).send({ code }).expect(400);
  });

  it("rejects a malformed email", async () => {
    await resetRateLimits(app); // the route allows 5 requests a minute
    await api()
      .post("/api/v1/auth/me/email")
      .set(bearer(token))
      .send({ email: "not-an-email" })
      .expect(422);
  });
});
