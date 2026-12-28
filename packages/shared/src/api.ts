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
  EMAIL_TAKEN: "EMAIL_TAKEN",
  EMAIL_UNCHANGED: "EMAIL_UNCHANGED",
  EMAIL_CODE_INVALID: "EMAIL_CODE_INVALID",
  EMAIL_CODE_EXPIRED: "EMAIL_CODE_EXPIRED",
  EMAIL_CODE_RATE_LIMITED: "EMAIL_CODE_RATE_LIMITED",

  // creators
  USERNAME_TAKEN: "USERNAME_TAKEN",
  USERNAME_RESERVED: "USERNAME_RESERVED",
  USERNAME_CHANGE_TOO_SOON: "USERNAME_CHANGE_TOO_SOON",
  PROFILE_NOT_FOUND: "PROFILE_NOT_FOUND",
  LIMIT_REACHED: "LIMIT_REACHED",
  VERIFICATION_ALREADY_PENDING: "VERIFICATION_ALREADY_PENDING",
  ALREADY_VERIFIED: "ALREADY_VERIFIED",
  NO_PENDING_VERIFICATION: "NO_PENDING_VERIFICATION",

  // business
  SLUG_TAKEN: "SLUG_TAKEN",
  SLUG_CHANGE_TOO_SOON: "SLUG_CHANGE_TOO_SOON",
  ACCOUNT_DELETE_BLOCKED: "ACCOUNT_DELETE_BLOCKED",
  RESTORE_WINDOW_EXPIRED: "RESTORE_WINDOW_EXPIRED",

  // media
  MEDIA_NOT_UPLOADED: "MEDIA_NOT_UPLOADED",
  MEDIA_INVALID: "MEDIA_INVALID",

  // jobs
  JOB_NOT_OPEN: "JOB_NOT_OPEN",
  JOB_APPLY_CLOSED: "JOB_APPLY_CLOSED",
  PROFILE_NOT_PUBLISHABLE: "PROFILE_NOT_PUBLISHABLE",
  ALREADY_APPLIED: "ALREADY_APPLIED",
  APPLICATION_NOT_WITHDRAWABLE: "APPLICATION_NOT_WITHDRAWABLE",
  INVITE_NOT_PENDING: "INVITE_NOT_PENDING",
  CONTRACT_INVALID_STATUS: "CONTRACT_INVALID_STATUS",
  REVISION_LIMIT_REACHED: "REVISION_LIMIT_REACHED",
  DISPUTE_NOT_OPEN: "DISPUTE_NOT_OPEN",
  REFUND_NO_PAYMENT: "REFUND_NO_PAYMENT",

  // chat
  CONVERSATION_NOT_FOUND: "CONVERSATION_NOT_FOUND",
  MESSAGE_TOO_LONG: "MESSAGE_TOO_LONG",
  MESSAGE_RATE_LIMITED: "MESSAGE_RATE_LIMITED",

  // payments / payouts
  PAYMENT_ALREADY_SUBMITTED: "PAYMENT_ALREADY_SUBMITTED",
  PAYMENT_NOT_PENDING: "PAYMENT_NOT_PENDING",
  PAYOUT_NOT_DUE: "PAYOUT_NOT_DUE",
  PAYOUT_DETAILS_MISSING: "PAYOUT_DETAILS_MISSING",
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
