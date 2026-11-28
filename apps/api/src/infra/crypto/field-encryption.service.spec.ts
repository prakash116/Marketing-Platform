import { randomBytes } from "node:crypto";
import { type ConfigService } from "../../config/config.service";
import { FieldEncryptionService, maskPan } from "./field-encryption.service";

const configWith = (key: string) => ({ get: () => key }) as unknown as ConfigService;

describe("FieldEncryptionService", () => {
  const service = new FieldEncryptionService(configWith(randomBytes(32).toString("base64")));

  it("round-trips and never contains the plaintext", () => {
    const encrypted = service.encrypt("ABCDE1234F");
    expect(encrypted).toMatch(/^v1\./);
    expect(encrypted).not.toContain("ABCDE1234F");
    expect(service.decrypt(encrypted)).toBe("ABCDE1234F");
  });

  it("uses a fresh IV each time", () => {
    expect(service.encrypt("ABCDE1234F")).not.toBe(service.encrypt("ABCDE1234F"));
  });

  it("rejects tampered ciphertext and other keys", () => {
    const encrypted = service.encrypt("ABCDE1234F");
    const parts = encrypted.split(".");
    parts[3] = Buffer.from("XXXXXXXXXX").toString("base64url");
    expect(() => service.decrypt(parts.join("."))).toThrow();

    const other = new FieldEncryptionService(configWith(randomBytes(32).toString("base64")));
    expect(() => other.decrypt(encrypted)).toThrow();
  });
});

describe("maskPan", () => {
  it("shows the first 5 and last character", () => {
    expect(maskPan("ABCDE1234F")).toBe("ABCDE****F");
  });
});
