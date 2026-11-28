import { ErrorCode, OTP_LENGTH, OTP_TTL_SECONDS } from "@aurevia/shared";
import { HttpStatus, Injectable, Logger } from "@nestjs/common";
import { randomInt } from "node:crypto";
import { ConfigService } from "../../../config/config.service";
import { AppException } from "../../../common/exceptions/app.exception";
import { type OtpProvider } from "./otp-provider";
import { OtpStore } from "./otp-store";

interface Msg91Response {
  type?: "success" | "error";
  message?: string;
  request_id?: string;
}

/**
 * MSG91 OTP (v5). We generate the code ourselves and pass it as `otp`, so verification stays
 * local (hashed in Redis) and works the same for every provider. Active when OTP_PROVIDER=msg91.
 * Docs: https://docs.msg91.com/otp/sendotp
 */
@Injectable()
export class Msg91OtpProvider implements OtpProvider {
  readonly name = "msg91";
  private readonly logger = new Logger(Msg91OtpProvider.name);

  constructor(
    private readonly store: OtpStore,
    private readonly config: ConfigService,
  ) {}

  generateCode(): string {
    return randomInt(0, 10 ** OTP_LENGTH)
      .toString()
      .padStart(OTP_LENGTH, "0");
  }

  async send(phone: string): Promise<void> {
    const code = this.generateCode();
    await this.store.save(phone, code);

    const url = new URL("/api/v5/otp", this.config.get("MSG91_BASE_URL"));
    url.searchParams.set("template_id", this.config.get("MSG91_TEMPLATE_ID") ?? "");
    url.searchParams.set("mobile", phone.replace(/^\+/, "")); // 91XXXXXXXXXX
    url.searchParams.set("otp", code);
    url.searchParams.set("otp_expiry", String(Math.round(OTP_TTL_SECONDS / 60)));

    let body: Msg91Response;
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: {
          authkey: this.config.get("MSG91_AUTH_KEY") ?? "",
          "content-type": "application/json",
          accept: "application/json",
        },
        body: "{}",
        signal: AbortSignal.timeout(10_000),
      });
      body = (await res.json().catch(() => ({}))) as Msg91Response;
      if (!res.ok || body.type !== "success") {
        throw new Error(body.message ?? `HTTP ${res.status}`);
      }
    } catch (err) {
      await this.store.consume(phone);
      this.logger.error({ err }, "MSG91 send failed");
      throw new AppException(
        HttpStatus.BAD_GATEWAY,
        ErrorCode.OTP_SEND_FAILED,
        "Could not send the OTP right now. Please try again.",
      );
    }
  }

  async verify(phone: string, code: string): Promise<boolean> {
    return (await this.store.check(phone, code)) === true;
  }
}
