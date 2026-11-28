import { type VerifyOtpResponse } from "@aurevia/shared";
import { type INestApplication } from "@nestjs/common";
import request from "supertest";
import { RedisService } from "../../src/infra/redis/redis.service";

export const TEST_OTP = process.env.OTP_STATIC_CODE ?? "123456";

/**
 * A fresh test phone from the e2e pool (+919000000001…99), unique across all spec files of a
 * run. Jest isolates module state and process.env per file, so the counter lives in Redis
 * (global setup flushes the test db, so every run starts at 1).
 */
export async function testPhone(app: INestApplication): Promise<string> {
  const n = await app.get(RedisService).client.incr("e2e:phone-seq");
  if (n > 99) throw new Error("e2e test phone pool exhausted (99)");
  return `+9190000000${String(n).padStart(2, "0")}`;
}

/** Remove OTP cooldown / counters / blocks for a phone so specs don't depend on each other. */
export async function resetOtpState(app: INestApplication, phone: string): Promise<void> {
  const redis = app.get(RedisService).client;
  const keys = await redis.keys(`otp:*${phone}`);
  if (keys.length) await redis.del(...keys);
  const ipKeys = await redis.keys("otp:hour:ip:*");
  if (ipKeys.length) await redis.del(...ipKeys);
}

/** Full OTP login. Returns the verify response (tokens + user). */
export async function login(app: INestApplication, phone: string): Promise<VerifyOtpResponse> {
  await resetOtpState(app, phone);
  const server = app.getHttpServer();
  await request(server).post("/api/v1/auth/otp/send").send({ phone }).expect(200);
  const res = await request(server)
    .post("/api/v1/auth/otp/verify")
    .send({ phone, code: TEST_OTP })
    .expect(200);
  return (res.body as { data: VerifyOtpResponse }).data;
}

/** Log in and add a role; returns an access token whose activeRole is that role. */
export async function loginAs(
  app: INestApplication,
  phone: string,
  role: "CREATOR" | "BUSINESS",
): Promise<{ accessToken: string; refreshToken: string; userId: string }> {
  const session = await login(app, phone);
  const res = await request(app.getHttpServer())
    .post("/api/v1/auth/roles")
    .set("authorization", `Bearer ${session.accessToken}`)
    .send({ role })
    .expect(200);
  return {
    accessToken: (res.body as { data: { accessToken: string } }).data.accessToken,
    refreshToken: session.refreshToken,
    userId: session.user.id,
  };
}

export const bearer = (token: string) => ({ authorization: `Bearer ${token}` });
