import { OTP_TTL_SECONDS } from "@aurevia/shared";
import { Injectable } from "@nestjs/common";
import { ConfigService } from "../../../config/config.service";
import { hmacHex, safeEqual } from "../../../common/utils/crypto";
import { RedisService } from "../../../infra/redis/redis.service";

const codeKey = (phone: string) => `otp:code:${phone}`;

/**
 * Codes live only in Redis, hashed (HMAC with a server secret) and expiring after 5 minutes.
 * A code can be used once.
 */
@Injectable()
export class OtpStore {
  private readonly secret: string;

  constructor(
    private readonly redis: RedisService,
    config: ConfigService,
  ) {
    this.secret = `otp:${config.get("JWT_REFRESH_SECRET")}`;
  }

  private hash(phone: string, code: string): string {
    return hmacHex(this.secret, `${phone}:${code}`);
  }

  async save(phone: string, code: string): Promise<void> {
    await this.redis.client.set(codeKey(phone), this.hash(phone, code), "EX", OTP_TTL_SECONDS);
  }

  /** `null` when no code was requested or it expired; otherwise whether it matches. */
  async check(phone: string, code: string): Promise<boolean | null> {
    const stored = await this.redis.client.get(codeKey(phone));
    if (stored === null) return null;
    return safeEqual(stored, this.hash(phone, code));
  }

  async consume(phone: string): Promise<void> {
    await this.redis.client.del(codeKey(phone));
  }
}
