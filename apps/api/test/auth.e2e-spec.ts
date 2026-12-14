import { type NestExpressApplication } from "@nestjs/platform-express";
import request from "supertest";
import { PrismaService } from "../src/infra/prisma/prisma.service";
import { TEST_OTP, bearer, resetOtpState, testPhone } from "./utils/auth";
import { createTestApp } from "./utils/create-test-app";

describe("Auth (e2e)", () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;

  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
  });

  afterAll(async () => {
    await app.close();
  });

  const api = () => request(app.getHttpServer());

  it("full flow: send → verify (new user) → me → add CREATOR → switch role → refresh → logout", async () => {
    const phone = await testPhone(app);
    await resetOtpState(app, phone);

    // send
    const send = await api().post("/api/v1/auth/otp/send").send({ phone }).expect(200);
    expect(send.body.data).toEqual({ resendInSeconds: 30, expiresInSeconds: 300 });
    // resend within 30s is limited
    const again = await api().post("/api/v1/auth/otp/send").send({ phone }).expect(429);
    expect(again.body.error.code).toBe("OTP_RATE_LIMITED");

    // wrong code first
    const wrong = await api()
      .post("/api/v1/auth/otp/verify")
      .send({ phone, code: "000000" })
      .expect(400);
    expect(wrong.body.error).toMatchObject({ code: "OTP_INVALID", details: { attemptsLeft: 4 } });

    // verify → new user, no roles yet
    const verify = await api()
      .post("/api/v1/auth/otp/verify")
      .send({ phone, code: TEST_OTP })
      .expect(200);
    const login = verify.body.data;
    expect(login).toMatchObject({
      isNewUser: true,
      accessToken: expect.any(String),
      refreshToken: expect.any(String),
      accessTokenExpiresIn: 900,
      user: { phone, roles: [], activeRole: null },
    });
    // the code is single-use
    await api().post("/api/v1/auth/otp/verify").send({ phone, code: TEST_OTP }).expect(400);

    // me
    const me = await api().get("/api/v1/auth/me").set(bearer(login.accessToken)).expect(200);
    expect(me.body.data).toMatchObject({ id: login.user.id, roles: [], activeRole: null });

    // ADMIN can never be self-assigned
    const admin = await api()
      .post("/api/v1/auth/roles")
      .set(bearer(login.accessToken))
      .send({ role: "ADMIN" })
      .expect(403);
    expect(admin.body.error.code).toBe("FORBIDDEN");

    // add CREATOR → new token carries the role
    const creator = await api()
      .post("/api/v1/auth/roles")
      .set(bearer(login.accessToken))
      .send({ role: "CREATOR" })
      .expect(200);
    expect(creator.body.data.user).toMatchObject({ roles: ["CREATOR"], activeRole: "CREATOR" });
    // an empty creator profile was created with the role
    expect(creator.body.data.user.profiles).toMatchObject({
      creator: { username: null, onboardingStep: 0, status: "DRAFT" },
      business: null,
    });

    // add BUSINESS too, then switch back to CREATOR
    const business = await api()
      .post("/api/v1/auth/roles")
      .set(bearer(creator.body.data.accessToken))
      .send({ role: "BUSINESS" })
      .expect(200);
    expect(business.body.data.user).toMatchObject({
      roles: ["CREATOR", "BUSINESS"],
      activeRole: "BUSINESS",
    });
    expect(business.body.data.user.profiles.business).toEqual({
      id: expect.any(String),
      deletedAt: null,
    });
    const switched = await api()
      .post("/api/v1/auth/active-role")
      .set(bearer(business.body.data.accessToken))
      .send({ role: "CREATOR" })
      .expect(200);
    expect(switched.body.data.user.activeRole).toBe("CREATOR");
    const notMine = await api()
      .post("/api/v1/auth/active-role")
      .set(bearer(switched.body.data.accessToken))
      .send({ role: "ADMIN" })
      .expect(403);
    expect(notMine.body.error.code).toBe("ROLE_NOT_ASSIGNED");

    // refresh rotates; the new access token reflects the DB roles
    const refreshed = await api()
      .post("/api/v1/auth/refresh")
      .send({ refreshToken: login.refreshToken })
      .expect(200);
    expect(refreshed.body.data.refreshToken).not.toBe(login.refreshToken);
    const meAfter = await api()
      .get("/api/v1/auth/me")
      .set(bearer(refreshed.body.data.accessToken))
      .expect(200);
    expect(meAfter.body.data.activeRole).toBe("CREATOR");

    // logout revokes the current session
    await api()
      .post("/api/v1/auth/logout")
      .set(bearer(refreshed.body.data.accessToken))
      .expect(200);
    const afterLogout = await api()
      .post("/api/v1/auth/refresh")
      .send({ refreshToken: refreshed.body.data.refreshToken })
      .expect(401);
    expect(afterLogout.body.error.code).toBe("REFRESH_TOKEN_INVALID");

    // audit trail
    const actions = (
      await prisma.auditLog.findMany({
        where: { actorId: login.user.id },
        select: { action: true },
      })
    ).map((a) => a.action);
    expect(actions).toEqual(
      expect.arrayContaining([
        "auth.login",
        "auth.role_added",
        "auth.role_switched",
        "auth.logout",
      ]),
    );
  });

  it("reusing a rotated refresh token revokes every session", async () => {
    const phone = await testPhone(app);
    await resetOtpState(app, phone);
    await api().post("/api/v1/auth/otp/send").send({ phone }).expect(200);
    const { body } = await api()
      .post("/api/v1/auth/otp/verify")
      .send({ phone, code: TEST_OTP })
      .expect(200);
    const first = body.data.refreshToken as string;

    const second = await api()
      .post("/api/v1/auth/refresh")
      .send({ refreshToken: first })
      .expect(200);
    const reuse = await api()
      .post("/api/v1/auth/refresh")
      .send({ refreshToken: first })
      .expect(401);
    expect(reuse.body.error.code).toBe("REFRESH_TOKEN_REUSED");
    await api()
      .post("/api/v1/auth/refresh")
      .send({ refreshToken: second.body.data.refreshToken })
      .expect(401);
  });

  it("5 wrong codes block the phone for 15 minutes", async () => {
    const phone = await testPhone(app);
    await resetOtpState(app, phone);
    await api().post("/api/v1/auth/otp/send").send({ phone }).expect(200);
    for (let i = 0; i < 4; i++) {
      await api().post("/api/v1/auth/otp/verify").send({ phone, code: "111111" }).expect(400);
    }
    const fifth = await api()
      .post("/api/v1/auth/otp/verify")
      .send({ phone, code: "111111" })
      .expect(429);
    expect(fifth.body.error).toMatchObject({
      code: "OTP_BLOCKED",
      details: { retryAfterSeconds: 900 },
    });

    // even the right code and new sends are refused while blocked
    await api().post("/api/v1/auth/otp/verify").send({ phone, code: TEST_OTP }).expect(429);
    await api().post("/api/v1/auth/otp/send").send({ phone }).expect(429);
  });

  it("only test phones work with the static provider", async () => {
    const res = await api()
      .post("/api/v1/auth/otp/send")
      .send({ phone: "+919876543210" })
      .expect(400);
    expect(res.body.error.code).toBe("OTP_PROVIDER_NOT_CONFIGURED");
  });

  it("validates the phone format", async () => {
    const res = await api().post("/api/v1/auth/otp/send").send({ phone: "98765" }).expect(422);
    expect(res.body.error.details[0].path).toBe("phone");
  });

  it("protected auth routes need a token", async () => {
    await api().get("/api/v1/auth/me").expect(401);
    await api().post("/api/v1/auth/roles").send({ role: "CREATOR" }).expect(401);
  });
});
