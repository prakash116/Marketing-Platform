import { ErrorCode } from "@aurevia/shared";
import { HttpStatus, Injectable } from "@nestjs/common";
import { ConfigService } from "../../../config/config.service";
import { AppException } from "../../../common/exceptions/app.exception";
import { type OtpProvider } from "./otp-provider";
import { OtpStore } from "./otp-store";

/**
 * Dev/test provider: no SMS. The code is always OTP_STATIC_CODE and only phones in
 * OTP_TEST_PHONES can log in. The env schema refuses this provider in production.
 */
@Injectable()
export class StaticOtpProvider implements OtpProvider {
  readonly name = "static";
  private readonly code: string;
  private readonly testPhones: Set<string>;

  constructor(
    private readonly store: OtpStore,
    config: ConfigService,
  ) {
    this.code = config.get("OTP_STATIC_CODE") ?? "";
    this.testPhones = new Set(config.get("OTP_TEST_PHONES"));
  }

  isTestPhone(phone: string): boolean {
    return this.testPhones.has(phone);
  }

  async send(phone: string): Promise<void> {
    if (!this.isTestPhone(phone)) {
      throw new AppException(
        HttpStatus.BAD_REQUEST,
        ErrorCode.OTP_PROVIDER_NOT_CONFIGURED,
        "SMS OTP is not configured. Use one of the test phone numbers.",
      );
    }
    await this.store.save(phone, this.code);
  }

  async verify(phone: string, code: string): Promise<boolean> {
    if (!this.isTestPhone(phone)) return false;
    const result = await this.store.check(phone, code);
    return result === true;
  }
}
