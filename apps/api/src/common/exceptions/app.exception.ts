import { ErrorCode, type ValidationIssue } from "@aurevia/shared";
import { HttpException, HttpStatus } from "@nestjs/common";

export interface AppExceptionBody {
  code: string;
  message: string;
  details?: unknown;
}

/** Throw this from services/controllers to control the exact error `code` and `details`. */
export class AppException extends HttpException {
  constructor(status: HttpStatus, code: string, message: string, details?: unknown) {
    super({ code, message, details } satisfies AppExceptionBody, status);
  }
}

export class ValidationException extends AppException {
  constructor(issues: ValidationIssue[], message = "Validation failed") {
    super(HttpStatus.UNPROCESSABLE_ENTITY, ErrorCode.VALIDATION_ERROR, message, issues);
  }
}

export function isAppExceptionBody(value: unknown): value is AppExceptionBody {
  return (
    typeof value === "object" &&
    value !== null &&
    typeof (value as AppExceptionBody).code === "string" &&
    typeof (value as AppExceptionBody).message === "string"
  );
}
