import { CREATOR_LIMITS, RESERVED_USERNAMES, USERNAME_REGEX } from "@aurevia/shared";
import { randomInt } from "node:crypto";

export type UsernameCheck =
  { ok: true; username: string } | { ok: false; username: string; reason: "INVALID" | "RESERVED" };

export function normalizeUsername(input: string): string {
  return input.trim().toLowerCase();
}

export function checkUsername(input: string): UsernameCheck {
  const username = normalizeUsername(input);
  if (!USERNAME_REGEX.test(username)) return { ok: false, username, reason: "INVALID" };
  if (RESERVED_USERNAMES.has(username)) return { ok: false, username, reason: "RESERVED" };
  return { ok: true, username };
}

/** Best-effort valid base from arbitrary input: "Riya Sharma!!" → "riya.sharma". */
export function sanitizeUsername(input: string): string {
  let base = normalizeUsername(input)
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/\s+/g, ".")
    .replace(/[^a-z0-9._]/g, "")
    .replace(/[._]{2,}/g, ".")
    .replace(/^[._]+|[._]+$/g, "")
    .slice(0, CREATOR_LIMITS.usernameMax - 4)
    .replace(/[._]+$/g, "");
  if (base.length < CREATOR_LIMITS.usernameMin) base = `${base || "creator"}${randomInt(100, 999)}`;
  return base;
}

/** Candidates in preference order: the clean base, then base_NN / base.NNN variants. */
export function usernameCandidates(input: string, count = 8): string[] {
  const base = sanitizeUsername(input);
  const out = new Set<string>();
  if (checkUsername(base).ok) out.add(base);
  while (out.size < count) {
    const suffix = out.size % 2 === 0 ? `_${randomInt(10, 99)}` : `.${randomInt(100, 999)}`;
    const candidate = `${base.slice(0, CREATOR_LIMITS.usernameMax - suffix.length)}${suffix}`;
    if (checkUsername(candidate).ok) out.add(candidate);
  }
  return [...out];
}
