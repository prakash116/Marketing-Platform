export const OTP_PROVIDER = Symbol("OTP_PROVIDER");

/**
 * Sends and checks one-time codes. Rate limiting, attempt counting and blocking live in
 * OtpService, so providers only deal with "deliver a code" and "is this code right".
 */
export interface OtpProvider {
  readonly name: string;
  send(phone: string): Promise<void>;
  verify(phone: string, code: string): Promise<boolean>;
}
