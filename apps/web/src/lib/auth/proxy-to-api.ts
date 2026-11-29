import "server-only";

import { apiPath } from "@aurevia/shared";
import { NextResponse } from "next/server";

import { env } from "@/config/env";
import { serverEnv } from "@/config/server-env";

import { checkCsrf } from "./csrf";
import { splitRefreshToken } from "./split-refresh-token";

import type { NextRequest } from "next/server";

export { splitRefreshToken };

/**
 * Shared plumbing for the /api/auth/* route handlers.
 *
 * These handlers exist so the browser never holds the refresh token in script-
 * reachable storage: the token lives in an httpOnly cookie that only this
 * server code can read, and the browser talks to the API through here.
 */

export interface ApiCall {
  path: string;
  body: unknown;
  /** Bearer token to forward, when the call needs an authenticated API user. */
  accessToken?: string | undefined;
}

export interface ApiCallResult {
  status: number;
  payload: unknown;
}

/** Rejects a cross-site request before it can reach the API. */
export function guardCsrf(request: NextRequest): NextResponse | null {
  const failure = checkCsrf(request, new URL(env.NEXT_PUBLIC_APP_URL).origin);
  if (!failure) return null;
  // The reason is logged, not returned: it would tell an attacker which check fired.
  console.warn(`[auth] ${failure.reason}`);
  return NextResponse.json(
    { success: false, error: { code: "FORBIDDEN", message: "Request rejected." } },
    { status: 403 },
  );
}

/**
 * Parses a JSON body, returning `undefined` for anything unparseable rather
 * than throwing: the API's Zod validation is what decides if it is acceptable.
 */
export async function readJson(request: NextRequest): Promise<unknown> {
  try {
    return (await request.json()) as unknown;
  } catch {
    return undefined;
  }
}

export async function callApi({ path, body, accessToken }: ApiCall): Promise<ApiCallResult> {
  const headers = new Headers({ "Content-Type": "application/json" });
  if (accessToken) headers.set("Authorization", `Bearer ${accessToken}`);

  // `path` is written without the global prefix, e.g. "/auth/otp/send".
  const response = await fetch(`${serverEnv.API_INTERNAL_URL}${apiPath(path)}`, {
    method: "POST",
    headers,
    body: JSON.stringify(body ?? {}),
    // Never let a hung API hold a Next.js worker open.
    signal: AbortSignal.timeout(15_000),
    cache: "no-store",
  });

  const contentType = response.headers.get("content-type") ?? "";
  const payload: unknown = contentType.includes("application/json")
    ? await response.json()
    : undefined;

  return { status: response.status, payload };
}

/** A failure that must not leak which internal call broke. */
export function upstreamUnavailable(): NextResponse {
  return NextResponse.json(
    { success: false, error: { code: "SERVICE_UNAVAILABLE", message: "Please try again." } },
    { status: 503 },
  );
}
