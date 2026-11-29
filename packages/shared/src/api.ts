/** Successful API envelope. */
export interface ApiSuccess<T> {
  success: true;
  data: T;
  meta?: Record<string, unknown>;
}

/** Error payload returned by every failing endpoint. */
export interface ApiError {
  /** Stable machine-readable code, e.g. `VALIDATION_ERROR`, `NOT_FOUND`. */
  code: string;
  message: string;
  details?: unknown;
  requestId: string;
}

export interface ApiFailure {
  success: false;
  error: ApiError;
}

export type ApiResponse<T> = ApiSuccess<T> | ApiFailure;

export interface PageMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface CursorMeta {
  limit: number;
  nextCursor: string | null;
  hasMore: boolean;
}

export type PaginationMeta = PageMeta | CursorMeta;

export interface PaginatedResponse<T, M extends PaginationMeta = PaginationMeta> {
  success: true;
  data: T[];
  meta: M;
}

/** Error codes used across the API. Feature modules may add their own. */
export const ErrorCode = {
  BAD_REQUEST: "BAD_REQUEST",
  UNAUTHORIZED: "UNAUTHORIZED",
  FORBIDDEN: "FORBIDDEN",
  NOT_FOUND: "NOT_FOUND",
  CONFLICT: "CONFLICT",
  PAYLOAD_TOO_LARGE: "PAYLOAD_TOO_LARGE",
  VALIDATION_ERROR: "VALIDATION_ERROR",
  TOO_MANY_REQUESTS: "TOO_MANY_REQUESTS",
  REQUEST_TIMEOUT: "REQUEST_TIMEOUT",
  SERVICE_UNAVAILABLE: "SERVICE_UNAVAILABLE",
  INTERNAL_ERROR: "INTERNAL_ERROR",

  // auth
  OTP_PROVIDER_NOT_CONFIGURED: "OTP_PROVIDER_NOT_CONFIGURED",
  OTP_RATE_LIMITED: "OTP_RATE_LIMITED",
  OTP_INVALID: "OTP_INVALID",
  OTP_EXPIRED: "OTP_EXPIRED",
  OTP_BLOCKED: "OTP_BLOCKED",
  OTP_SEND_FAILED: "OTP_SEND_FAILED",
  ACCOUNT_SUSPENDED: "ACCOUNT_SUSPENDED",
  REFRESH_TOKEN_INVALID: "REFRESH_TOKEN_INVALID",
  REFRESH_TOKEN_REUSED: "REFRESH_TOKEN_REUSED",
  ROLE_NOT_ASSIGNED: "ROLE_NOT_ASSIGNED",

  // creators
  USERNAME_TAKEN: "USERNAME_TAKEN",
  USERNAME_RESERVED: "USERNAME_RESERVED",
  USERNAME_CHANGE_TOO_SOON: "USERNAME_CHANGE_TOO_SOON",
  PROFILE_NOT_FOUND: "PROFILE_NOT_FOUND",
  LIMIT_REACHED: "LIMIT_REACHED",
  VERIFICATION_ALREADY_PENDING: "VERIFICATION_ALREADY_PENDING",
  ALREADY_VERIFIED: "ALREADY_VERIFIED",
  NO_PENDING_VERIFICATION: "NO_PENDING_VERIFICATION",

  // media
  MEDIA_NOT_UPLOADED: "MEDIA_NOT_UPLOADED",
  MEDIA_INVALID: "MEDIA_INVALID",
} as const;
export type ErrorCode = (typeof ErrorCode)[keyof typeof ErrorCode];

/** Shape of each entry in `error.details` for `VALIDATION_ERROR`. */
export interface ValidationIssue {
  path: string;
  message: string;
  code: string;
}

/**
 * Global prefix every HTTP route is mounted under (`app.setGlobalPrefix`).
 *
 * It lives here because both sides need it and they must not disagree: the API
 * mounts it, and the web app's server-side proxy routes and browser client
 * prepend it. Getting this wrong is a 404 that only shows up at runtime.
 */
export const API_VERSION_PREFIX = "api/v1";

/** `"/auth/otp/send"` -> `"/api/v1/auth/otp/send"`. */
export function apiPath(path: string): string {
  const suffix = path.startsWith("/") ? path : `/${path}`;
  return `/${API_VERSION_PREFIX}${suffix}`;
}
