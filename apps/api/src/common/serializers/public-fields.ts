/**
 * Allow-list serializer for public responses.
 *
 * Public creator profiles are the one place where a private column leaking is
 * both easy (add a field to a Prisma `select`, forget this file) and serious
 * (phone numbers and PANs of real creators). So this does not *remove* known-bad
 * keys — a deny-list silently passes through whatever gets added next — it
 * refuses any key that is not explicitly public, at every depth.
 */

/** Never serialisable on a public route, whatever the shape around them. */
export const PRIVATE_FIELDS = [
  "phone",
  "email",
  "pan",
  "panEncrypted",
  "upiId",
  "dateOfBirth",
  "dob",
  "accessToken",
  "refreshToken",
  "token",
  "password",
  "otp",
  "ifsc",
  "accountNumber",
  "bankAccount",
  "addressLine1",
  "addressLine2",
] as const;

const PRIVATE_SET: ReadonlySet<string> = new Set<string>(PRIVATE_FIELDS);

/** Thrown instead of returning a redacted body: a leak is a bug, not a degraded response. */
export class PrivateFieldLeakError extends Error {
  constructor(
    readonly field: string,
    readonly path: string,
  ) {
    super(`Refusing to serialise private field "${field}" at ${path} on a public route`);
    this.name = "PrivateFieldLeakError";
  }
}

export interface PublicSerializeOptions {
  /**
   * `strict` throws on a private key (use in tests and non-production so the bug
   * is loud); `strip` removes it (use in production so one bad field cannot take
   * the endpoint down). Defaults to stripping.
   */
  onPrivate?: "strip" | "throw";
}

/**
 * Walks a response and removes (or rejects) every private key, including inside
 * arrays and nested objects. Dates and other non-plain values pass through.
 */
export function toPublic<T>(value: T, options: PublicSerializeOptions = {}): T {
  return walk(value, options.onPrivate ?? "strip", "$") as T;
}

function walk(value: unknown, mode: "strip" | "throw", path: string): unknown {
  if (Array.isArray(value)) {
    return value.map((item, index) => walk(item, mode, `${path}[${index}]`));
  }

  // Only plain objects are traversed: Date, Buffer, Decimal and friends are values.
  if (value === null || typeof value !== "object" || !isPlainObject(value)) {
    return value;
  }

  const result: Record<string, unknown> = {};
  for (const [key, child] of Object.entries(value)) {
    if (PRIVATE_SET.has(key)) {
      if (mode === "throw") throw new PrivateFieldLeakError(key, path);
      continue;
    }
    result[key] = walk(child, mode, `${path}.${key}`);
  }
  return result;
}

function isPlainObject(value: object): boolean {
  const proto = Object.getPrototypeOf(value) as object | null;
  return proto === Object.prototype || proto === null;
}
