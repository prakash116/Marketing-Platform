import { ErrorCode, type ValidationIssue } from "@aurevia/shared";
import { HttpException, HttpStatus } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { type ZodError } from "zod";
import { isAppExceptionBody } from "../exceptions/app.exception";

export interface MappedError {
  status: number;
  code: string;
  message: string;
  details?: unknown;
}

const STATUS_CODES: Record<number, string> = {
  400: ErrorCode.BAD_REQUEST,
  401: ErrorCode.UNAUTHORIZED,
  403: ErrorCode.FORBIDDEN,
  404: ErrorCode.NOT_FOUND,
  408: ErrorCode.REQUEST_TIMEOUT,
  409: ErrorCode.CONFLICT,
  413: ErrorCode.PAYLOAD_TOO_LARGE,
  422: ErrorCode.VALIDATION_ERROR,
  429: ErrorCode.TOO_MANY_REQUESTS,
  503: ErrorCode.SERVICE_UNAVAILABLE,
};

export function codeForStatus(status: number): string {
  return STATUS_CODES[status] ?? (status >= 500 ? ErrorCode.INTERNAL_ERROR : ErrorCode.BAD_REQUEST);
}

export function isZodError(error: unknown): error is ZodError {
  return (
    error instanceof Error &&
    error.name === "ZodError" &&
    Array.isArray((error as Partial<ZodError>).issues)
  );
}

export function zodIssues(error: ZodError): ValidationIssue[] {
  return error.issues.map((issue) => ({
    path: issue.path.map(String).join("."),
    message: issue.message,
    code: issue.code,
  }));
}

/** Errors thrown by body-parser (payload too large, malformed JSON) carry an HTTP status. */
function isHttpLikeError(error: unknown): error is Error & { status: number; expose?: boolean } {
  if (!(error instanceof Error)) return false;
  const status = (error as Error & { status?: unknown }).status;
  return typeof status === "number" && status >= 400 && status < 600;
}

function mapPrismaError(error: Prisma.PrismaClientKnownRequestError): MappedError | undefined {
  switch (error.code) {
    case "P2002":
      return {
        status: HttpStatus.CONFLICT,
        code: ErrorCode.CONFLICT,
        message: "A record with these values already exists",
        details: { fields: error.meta?.target },
      };
    case "P2003":
      return {
        status: HttpStatus.CONFLICT,
        code: ErrorCode.CONFLICT,
        message: "Related record constraint failed",
        details: { field: error.meta?.field_name },
      };
    case "P2025":
      return {
        status: HttpStatus.NOT_FOUND,
        code: ErrorCode.NOT_FOUND,
        message: "Record not found",
      };
    default:
      return undefined;
  }
}

/** Turn any thrown value into the single API error shape (minus requestId). */
export function mapError(exception: unknown): MappedError {
  if (isZodError(exception)) {
    return {
      status: HttpStatus.UNPROCESSABLE_ENTITY,
      code: ErrorCode.VALIDATION_ERROR,
      message: "Validation failed",
      details: zodIssues(exception),
    };
  }

  if (exception instanceof Prisma.PrismaClientKnownRequestError) {
    const mapped = mapPrismaError(exception);
    if (mapped) return mapped;
  }

  if (exception instanceof HttpException) {
    const status = exception.getStatus();
    const body = exception.getResponse();
    if (isAppExceptionBody(body)) {
      return { status, code: body.code, message: body.message, details: body.details };
    }
    let message = exception.message;
    if (typeof body === "object" && body !== null && "message" in body) {
      const raw: unknown = body.message;
      message = Array.isArray(raw) ? raw.join(", ") : String(raw);
    } else if (typeof body === "string") {
      message = body;
    }
    if (status === 429) message = "Too many requests, please try again later";
    return { status, code: codeForStatus(status), message };
  }

  if (isHttpLikeError(exception)) {
    const status = exception.status;
    return {
      status,
      code: codeForStatus(status),
      message:
        status === 413
          ? "Request body is too large"
          : exception.expose !== false
            ? exception.message
            : "Bad request",
    };
  }

  return {
    status: HttpStatus.INTERNAL_SERVER_ERROR,
    code: ErrorCode.INTERNAL_ERROR,
    message: "Internal server error",
  };
}
