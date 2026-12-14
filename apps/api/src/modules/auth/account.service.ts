import { createHash, randomInt, timingSafeEqual } from "node:crypto";
import {
  EMAIL_CHANGE,
  type EmailChangeRequested,
  ErrorCode,
  type MeResponse,
  OTP_LENGTH,
} from "@aurevia/shared";
import { HttpStatus, Injectable, Logger } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { AppException } from "../../common/exceptions/app.exception";
import { type RequestMeta } from "../../common/utils/request-meta";
import { ConfigService } from "../../config/config.service";
import { MailService } from "../../infra/mail/mail.service";
import { PrismaService } from "../../infra/prisma/prisma.service";
import { RedisService } from "../../infra/redis/redis.service";
import { AuditService } from "../audit/audit.service";
import { AuthService } from "./auth.service";

const keys = {
  pending: (userId: string) => `email-change:${userId}`,
  cooldown: (userId: string) => `email-change:cooldown:${userId}`,
  hour: (userId: string) => `email-change:hour:${userId}`,
};

interface PendingEmailChange {
  email: string;
  codeHash: string;
  fails: number;
}

/**
 * Account settings that live on the user rather than a role profile: display name and the
 * email notifications are sent to. A new email is only saved once the 6-digit code mailed to
 * it is typed back, so nobody can point another person's inbox at their notifications.
 */
@Injectable()
export class AccountService {
  private readonly logger = new Logger(AccountService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
    private readonly mail: MailService,
    private readonly audit: AuditService,
    private readonly auth: AuthService,
    private readonly config: ConfigService,
  ) {}

  async updateName(userId: string, name: string): Promise<MeResponse> {
    await this.prisma.user.update({ where: { id: userId }, data: { name } });
    return this.auth.me(userId);
  }

  async requestEmailChange(
    userId: string,
    email: string,
    meta: RequestMeta,
  ): Promise<EmailChangeRequested> {
    const user = await this.prisma.user.findUniqueOrThrow({
      where: { id: userId },
      select: { email: true },
    });
    if (user.email === email) {
      throw new AppException(
        HttpStatus.BAD_REQUEST,
        ErrorCode.EMAIL_UNCHANGED,
        "This is already your email",
      );
    }
    await this.assertEmailFree(userId, email);

    const redis = this.redis.client;
    const cooldown = await redis.set(
      keys.cooldown(userId),
      "1",
      "EX",
      EMAIL_CHANGE.resendSeconds,
      "NX",
    );
    if (cooldown !== "OK") {
      throw this.rateLimited(
        await redis.ttl(keys.cooldown(userId)),
        "Please wait before requesting a new code",
      );
    }
    const sent = await redis
      .multi()
      .incr(keys.hour(userId))
      .expire(keys.hour(userId), 3_600, "NX")
      .exec();
    if (Number(sent?.[0]?.[1] ?? 0) > EMAIL_CHANGE.perHour) {
      throw this.rateLimited(await redis.ttl(keys.hour(userId)), "Too many codes requested");
    }

    const code = String(randomInt(0, 10 ** OTP_LENGTH)).padStart(OTP_LENGTH, "0");
    const pending: PendingEmailChange = { email, codeHash: this.hash(userId, code), fails: 0 };
    await redis.set(
      keys.pending(userId),
      JSON.stringify(pending),
      "EX",
      EMAIL_CHANGE.codeTtlSeconds,
    );

    try {
      await this.mail.send({
        to: email,
        subject: `${code} is your Aurevia verification code`,
        text: `Your Aurevia verification code is ${code}. It expires in ${EMAIL_CHANGE.codeTtlSeconds / 60} minutes.\n\nIf you didn't ask to add this email to an Aurevia account, ignore this message.`,
        html: codeEmailHtml(code),
      });
    } catch (err) {
      await redis.del(keys.cooldown(userId), keys.pending(userId));
      this.logger.warn({ err }, "Email verification code could not be sent");
      throw new AppException(
        HttpStatus.SERVICE_UNAVAILABLE,
        ErrorCode.SERVICE_UNAVAILABLE,
        "We couldn't send the email. Please try again.",
      );
    }
    if (!this.config.isProduction) {
      // Local dev without a mail catcher: the code is still recoverable from the API log.
      this.logger.debug({ userId }, `Email verification code: ${code}`);
    }
    await this.audit.log({
      actorId: userId,
      action: "account.email_change_requested",
      entity: "User",
      entityId: userId,
      ip: meta.ip,
    });
    return {
      email,
      expiresInSeconds: EMAIL_CHANGE.codeTtlSeconds,
      resendInSeconds: EMAIL_CHANGE.resendSeconds,
    };
  }

  async verifyEmailChange(userId: string, code: string, meta: RequestMeta): Promise<MeResponse> {
    const redis = this.redis.client;
    const raw = await redis.get(keys.pending(userId));
    if (!raw) {
      throw new AppException(
        HttpStatus.BAD_REQUEST,
        ErrorCode.EMAIL_CODE_EXPIRED,
        "This code has expired. Request a new one.",
      );
    }
    const pending = JSON.parse(raw) as PendingEmailChange;
    if (!this.matches(pending.codeHash, this.hash(userId, code))) {
      const fails = pending.fails + 1;
      if (fails >= EMAIL_CHANGE.maxWrongAttempts) {
        await redis.del(keys.pending(userId));
        throw new AppException(
          HttpStatus.BAD_REQUEST,
          ErrorCode.EMAIL_CODE_EXPIRED,
          "Too many wrong codes. Request a new one.",
        );
      }
      await redis.set(keys.pending(userId), JSON.stringify({ ...pending, fails }), "KEEPTTL");
      throw new AppException(
        HttpStatus.BAD_REQUEST,
        ErrorCode.EMAIL_CODE_INVALID,
        "Incorrect code",
        {
          attemptsLeft: EMAIL_CHANGE.maxWrongAttempts - fails,
        },
      );
    }

    await this.assertEmailFree(userId, pending.email);
    try {
      await this.prisma.user.update({ where: { id: userId }, data: { email: pending.email } });
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
        throw this.emailTaken();
      }
      throw err;
    }
    await redis.del(keys.pending(userId));
    await this.audit.log({
      actorId: userId,
      action: "account.email_changed",
      entity: "User",
      entityId: userId,
      ip: meta.ip,
    });
    return this.auth.me(userId);
  }

  private async assertEmailFree(userId: string, email: string): Promise<void> {
    const owner = await this.prisma.user.findUnique({ where: { email }, select: { id: true } });
    if (owner && owner.id !== userId) throw this.emailTaken();
  }

  private hash(userId: string, code: string): string {
    return createHash("sha256").update(`${userId}:${code}`).digest("hex");
  }

  private matches(a: string, b: string): boolean {
    const left = Buffer.from(a, "hex");
    const right = Buffer.from(b, "hex");
    return left.length === right.length && timingSafeEqual(left, right);
  }

  private emailTaken(): AppException {
    return new AppException(
      HttpStatus.CONFLICT,
      ErrorCode.EMAIL_TAKEN,
      "This email is already used by another account",
    );
  }

  private rateLimited(retryAfterSeconds: number, message: string): AppException {
    return new AppException(
      HttpStatus.TOO_MANY_REQUESTS,
      ErrorCode.EMAIL_CODE_RATE_LIMITED,
      message,
      { retryAfterSeconds: Math.max(retryAfterSeconds, 1) },
    );
  }
}

/** The code is the only dynamic value (digits only), so nothing needs escaping. */
function codeEmailHtml(code: string): string {
  return `<!doctype html>
<html>
  <body style="margin:0;padding:24px;background:#f8fafc;font-family:ui-sans-serif,system-ui,-apple-system,sans-serif;">
    <div style="max-width:480px;margin:0 auto;background:#ffffff;border-radius:12px;padding:32px;">
      <p style="margin:0 0 16px;font-size:13px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:#16a34a;">Aurevia</p>
      <h1 style="margin:0 0 12px;font-size:20px;line-height:1.3;color:#0f172a;">Confirm your email</h1>
      <p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:#334155;">Enter this code in Aurevia to add this email to your account. It expires in ${EMAIL_CHANGE.codeTtlSeconds / 60} minutes.</p>
      <p style="margin:0 0 24px;font-size:32px;font-weight:700;letter-spacing:.3em;color:#0f172a;">${code}</p>
      <p style="margin:0;font-size:12px;color:#94a3b8;">If you didn't ask for this, you can ignore this email.</p>
    </div>
  </body>
</html>`;
}
