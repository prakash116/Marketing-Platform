import { ErrorCode, OTP_RESEND_SECONDS } from "@aurevia/shared";
import { HttpStatus, Inject, Injectable } from "@nestjs/common";
import { AppException } from "../../../common/exceptions/app.exception";
import { ConfigService } from "../../../config/config.service";
import { RedisService } from "../../../infra/redis/redis.service";
import { OTP_PROVIDER, type OtpProvider } from "./otp-provider";
import { OtpStore } from "./otp-store";

export const OTP_LIMITS = {
  resendSeconds: OTP_RESEND_SECONDS,
  perPhonePerHour: 5,
  perIpPerHour: 20,
  maxWrongAttempts: 5,
  blockSeconds: 15 * 60,
} as const;

const keys = {
  cooldown: (phone: string) => `otp:cooldown:${phone}`,
  phoneHour: (phone: string) => `otp:hour:phone:${phone}`,
  ipHour: (ip: string) => `otp:hour:ip:${ip}`,
  fails: (phone: string) => `otp:fails:${phone}`,
  block: (phone: string) => `otp:block:${phone}`,
};

/** Rate limits, wrong-attempt counting and blocking around the configured OtpProvider. */
@Injectable()
export class OtpService {
  constructor(
    @Inject(OTP_PROVIDER) private readonly provider: OtpProvider,
    private readonly store: OtpStore,
    private readonly redis: RedisService,
    config: ConfigService,
  ) {
    this.limitsDisabled = config.get("OTP_DISABLE_RATE_LIMITS");
  }

  /** CI/e2e only (refused in production by the env schema). */
  private readonly limitsDisabled: boolean;

  get providerName(): string {
    return this.provider.name;
  }

  async send(phone: string, ip: string | null): Promise<void> {
    if (this.limitsDisabled) {
      await this.provider.send(phone);
      return;
    }
    await this.assertNotBlocked(phone);

    const redis = this.redis.client;
    const cooldownSet = await redis.set(
      keys.cooldown(phone),
      "1",
      "EX",
      OTP_LIMITS.resendSeconds,
      "NX",
    );
    if (cooldownSet !== "OK") {
      throw this.rateLimited(
        await redis.ttl(keys.cooldown(phone)),
        "Please wait before requesting a new code",
      );
    }

    const phoneCount = await this.hit(keys.phoneHour(phone));
    if (phoneCount > OTP_LIMITS.perPhonePerHour) {
      throw this.rateLimited(
        await redis.ttl(keys.phoneHour(phone)),
        "Too many codes requested for this number",
      );
    }
    if (ip) {
      const ipCount = await this.hit(keys.ipHour(ip));
      if (ipCount > OTP_LIMITS.perIpPerHour) {
        throw this.rateLimited(
          await redis.ttl(keys.ipHour(ip)),
          "Too many codes requested from this network",
        );
      }
    }

    try {
      await this.provider.send(phone);
    } catch (err) {
      // A failed send (unknown test number, SMS outage) should not lock the user out of retrying.
      await redis.del(keys.cooldown(phone));
      throw err;
    }
  }

  /** Throws on a wrong/expired code; 5 wrong tries block the phone for 15 minutes. */
  async verify(phone: string, code: string): Promise<void> {
    await this.assertNotBlocked(phone);

    const ok = await this.provider.verify(phone, code);
    if (ok) {
      await this.store.consume(phone);
      await this.redis.client.del(keys.fails(phone));
      return;
    }

    if (this.limitsDisabled) {
      throw new AppException(HttpStatus.BAD_REQUEST, ErrorCode.OTP_INVALID, "Incorrect code");
    }
    const fails = await this.hit(keys.fails(phone), OTP_LIMITS.blockSeconds);
    if (fails >= OTP_LIMITS.maxWrongAttempts) {
      await this.redis.client
        .multi()
        .set(keys.block(phone), "1", "EX", OTP_LIMITS.blockSeconds)
        .del(keys.fails(phone))
        .exec();
      await this.store.consume(phone);
      throw this.blocked(OTP_LIMITS.blockSeconds);
    }

    const hasCode = (await this.store.check(phone, code)) !== null;
    throw new AppException(
      HttpStatus.BAD_REQUEST,
      hasCode ? ErrorCode.OTP_INVALID : ErrorCode.OTP_EXPIRED,
      hasCode ? "Incorrect code" : "This code has expired. Request a new one.",
      { attemptsLeft: OTP_LIMITS.maxWrongAttempts - fails },
    );
  }

  private async assertNotBlocked(phone: string): Promise<void> {
    const ttl = await this.redis.client.ttl(keys.block(phone));
    if (ttl > 0) throw this.blocked(ttl);
  }

  /** Fixed-window counter: INCR and set the expiry only on the first hit. */
  private async hit(key: string, windowSeconds = 3_600): Promise<number> {
    const result = await this.redis.client
      .multi()
      .incr(key)
      .expire(key, windowSeconds, "NX")
      .exec();
    return Number(result?.[0]?.[1] ?? 0);
  }

  private rateLimited(retryAfterSeconds: number, message: string): AppException {
    return new AppException(HttpStatus.TOO_MANY_REQUESTS, ErrorCode.OTP_RATE_LIMITED, message, {
      retryAfterSeconds: Math.max(retryAfterSeconds, 1),
    });
  }

  private blocked(retryAfterSeconds: number): AppException {
    return new AppException(
      HttpStatus.TOO_MANY_REQUESTS,
      ErrorCode.OTP_BLOCKED,
      "Too many wrong codes. Try again in 15 minutes.",
      { retryAfterSeconds },
    );
  }
}
