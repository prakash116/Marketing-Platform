import { apiPath } from "@aurevia/shared";

import { env } from "@/config/env";
import { refreshAccessToken } from "@/lib/auth/refresh";
import { getAccessToken } from "@/stores/auth-store";

/**
 * Minimal typed fetch wrapper for the backend API.
 *
 * - The browser calls the NestJS API directly (`NEXT_PUBLIC_API_URL`), not through a Next.js
 *   proxy route — only the cookie-bearing `/api/auth/*` bootstrapping goes through those (see
 *   `lib/auth/session.ts`). An authenticated call instead carries the in-memory access token
 *   (`stores/auth-store.ts`) as a Bearer header — pass `auth: true` for every creator/business/
 *   admin endpoint.
 * - JSON in, JSON out. The full `{success, data, meta?}` / `{success:false, error}` envelope is
 *   returned as-is — callers type `TResponse` as that envelope and read `.data` themselves.
 * - 15 s timeout via `AbortSignal.timeout`.
 * - Non-2xx responses throw a typed `ApiError`.
 */

export const API_TIMEOUT_MS = 15_000;

type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

export interface ApiOptions<TBody = unknown> extends Omit<RequestInit, "body" | "method"> {
  method?: HttpMethod;
  body?: TBody;
  /** Override the default 15 s timeout. */
  timeoutMs?: number;
  /** Attach the current access token and, on a 401, refresh once and retry. */
  auth?: boolean;
}

export class ApiError extends Error {
  readonly status: number;
  readonly code: string | undefined;
  readonly details: unknown;

  constructor(message: string, status: number, code?: string, details?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
  }

  get isClientError(): boolean {
    return this.status >= 400 && this.status < 500;
  }
}

interface ErrorBody {
  message?: string;
  code?: string;
  details?: unknown;
}

async function parseBody<T>(response: Response): Promise<T | undefined> {
  if (response.status === 204) return undefined;
  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) return undefined;
  return (await response.json()) as T;
}

async function send<TResponse, TBody>(
  path: string,
  options: Omit<ApiOptions<TBody>, "auth">,
  bearerToken?: string | null,
): Promise<TResponse> {
  const { method = "GET", body, timeoutMs = API_TIMEOUT_MS, headers, signal, ...rest } = options;

  const url = path.startsWith("http") ? path : `${env.NEXT_PUBLIC_API_URL}${apiPath(path)}`;

  // Build headers through the Headers class: `headers` is a HeadersInit, so it
  // may be a Headers instance or a string[][] pair list, neither of which
  // survives an object spread (they become numeric keys and the header is lost).
  const requestHeaders = new Headers({ Accept: "application/json" });
  if (body !== undefined) requestHeaders.set("Content-Type", "application/json");
  if (bearerToken) requestHeaders.set("Authorization", `Bearer ${bearerToken}`);
  for (const [name, headerValue] of new Headers(headers)) {
    requestHeaders.set(name, headerValue);
  }

  const response = await fetch(url, {
    ...rest,
    method,
    credentials: "include",
    signal: signal ?? AbortSignal.timeout(timeoutMs),
    headers: requestHeaders,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (!response.ok) {
    // The API wraps errors as `{ success: false, error: { code, message, details } }`; a bare
    // `{ message }` (proxies, older endpoints) is still accepted.
    const raw = await parseBody<ErrorBody & { error?: ErrorBody }>(response).catch(() => undefined);
    const errorBody = raw?.error ?? raw;
    throw new ApiError(
      errorBody?.message ?? `Request failed with status ${response.status}`,
      response.status,
      errorBody?.code,
      errorBody?.details,
    );
  }

  return (await parseBody<TResponse>(response)) as TResponse;
}

async function fetchBlob(path: string, bearerToken: string | null): Promise<Response> {
  return fetch(`${env.NEXT_PUBLIC_API_URL}${apiPath(path)}`, {
    credentials: "include",
    signal: AbortSignal.timeout(API_TIMEOUT_MS),
    headers: bearerToken ? { Authorization: `Bearer ${bearerToken}` } : undefined,
  });
}

/** Authenticated GET of a non-JSON body (e.g. a CSV export), with the same 401 → refresh retry. */
export async function apiBlob(path: string): Promise<Blob> {
  let response = await fetchBlob(path, getAccessToken());
  if (response.status === 401) {
    const refreshed = await refreshAccessToken();
    if (refreshed) response = await fetchBlob(path, refreshed.accessToken);
  }
  if (!response.ok)
    throw new ApiError(`Request failed with status ${response.status}`, response.status);
  return response.blob();
}

export async function api<TResponse, TBody = unknown>(
  path: string,
  options: ApiOptions<TBody> = {},
): Promise<TResponse> {
  const { auth, ...rest } = options;
  if (!auth) return send<TResponse, TBody>(path, rest);

  try {
    return await send<TResponse, TBody>(path, rest, getAccessToken());
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      const refreshed = await refreshAccessToken();
      if (refreshed) return send<TResponse, TBody>(path, rest, refreshed.accessToken);
    }
    throw error;
  }
}
