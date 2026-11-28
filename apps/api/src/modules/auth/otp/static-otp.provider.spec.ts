import { type ConfigService } from "../../../config/config.service";
import { AppException } from "../../../common/exceptions/app.exception";
import { type OtpStore } from "./otp-store";
import { StaticOtpProvider } from "./static-otp.provider";

class MemoryStore {
  codes = new Map<string, string>();
  async save(phone: string, code: string) {
    this.codes.set(phone, code);
  }
  async check(phone: string, code: string) {
    const stored = this.codes.get(phone);
    return stored === undefined ? null : stored === code;
  }
  async consume(phone: string) {
    this.codes.delete(phone);
  }
}

const env: Record<string, unknown> = {
  OTP_STATIC_CODE: "123456",
  OTP_TEST_PHONES: ["+919999999991"],
};
const config = { get: (k: string) => env[k] } as unknown as ConfigService;

describe("StaticOtpProvider", () => {
  const store = new MemoryStore();
  const provider = new StaticOtpProvider(store as unknown as OtpStore, config);

  it("sends (stores) the static code for test phones", async () => {
    await provider.send("+919999999991");
    expect(await provider.verify("+919999999991", "123456")).toBe(true);
    expect(await provider.verify("+919999999991", "000000")).toBe(false);
  });

  it("refuses any other number with OTP_PROVIDER_NOT_CONFIGURED", async () => {
    let error: unknown;
    try {
      await provider.send("+919876543210");
    } catch (e) {
      error = e;
    }
    expect(error).toBeInstanceOf(AppException);
    expect((error as AppException).getResponse()).toMatchObject({
      code: "OTP_PROVIDER_NOT_CONFIGURED",
    });
    expect(await provider.verify("+919876543210", "123456")).toBe(false);
  });
});
