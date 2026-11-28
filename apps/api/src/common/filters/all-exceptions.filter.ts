import { type ApiFailure } from "@aurevia/shared";
import { type ArgumentsHost, Catch, type ExceptionFilter, Logger } from "@nestjs/common";
import * as Sentry from "@sentry/nestjs";
import { type Request, type Response } from "express";
import { REQUEST_ID_HEADER, resolveRequestId } from "../utils/request-id";
import { mapError } from "./error-mapper";

/** Every error leaves the API as `{ success: false, error: { code, message, details?, requestId } }`. */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const mapped = mapError(exception);

    if (mapped.status >= 500) {
      this.logger.error(
        { err: exception, code: mapped.code },
        exception instanceof Error ? exception.message : "Unhandled exception",
      );
      Sentry.captureException(exception);
    }

    if (host.getType() === "ws") {
      const client = host.switchToWs().getClient<{ emit?: (ev: string, data: unknown) => void }>();
      client.emit?.("exception", { code: mapped.code, message: mapped.message });
      return;
    }
    if (host.getType() !== "http") return;

    const ctx = host.switchToHttp();
    const req = ctx.getRequest<Request>();
    const res = ctx.getResponse<Response>();
    const requestId = resolveRequestId(req, res);

    if (res.headersSent) return;

    const body: ApiFailure = {
      success: false,
      error: {
        code: mapped.code,
        message: mapped.message,
        ...(mapped.details !== undefined && { details: mapped.details }),
        requestId,
      },
    };
    res.setHeader(REQUEST_ID_HEADER, requestId);
    res.status(mapped.status).json(body);
  }
}
