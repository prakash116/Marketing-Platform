import { randomBytes, randomUUID } from "node:crypto";

const ALPHABET = "0123456789abcdefghijklmnopqrstuvwxyz";

/** Cryptographically random lowercase base36 string. */
export function randomId(length = 24): string {
  const bytes = randomBytes(length);
  let out = "";
  for (let i = 0; i < length; i++) out += ALPHABET[bytes[i]! % ALPHABET.length];
  return out;
}

/**
 * Collision-resistant, URL-safe id that starts with a letter (like cuid).
 * Database rows use Prisma's `cuid()`; use this for ids created in app code (jobs, keys, files).
 */
export function newId(): string {
  const timePart = Date.now().toString(36);
  return `c${timePart}${randomId(16)}`;
}

export function newUuid(): string {
  return randomUUID();
}
