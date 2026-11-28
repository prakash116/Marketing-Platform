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
} as const;
export type ErrorCode = (typeof ErrorCode)[keyof typeof ErrorCode];

/** Shape of each entry in `error.details` for `VALIDATION_ERROR`. */
export interface ValidationIssue {
  path: string;
  message: string;
  code: string;
}
