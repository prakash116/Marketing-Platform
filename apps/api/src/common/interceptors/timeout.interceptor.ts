import {
  type CallHandler,
  type ExecutionContext,
  Injectable,
  type NestInterceptor,
  RequestTimeoutException,
} from "@nestjs/common";
import { type Observable, TimeoutError, catchError, throwError, timeout } from "rxjs";
import { ConfigService } from "../../config/config.service";

/** Fails HTTP requests that take longer than `REQUEST_TIMEOUT_MS` with 408. */
@Injectable()
export class TimeoutInterceptor implements NestInterceptor {
  private readonly ms: number;

  constructor(config: ConfigService) {
    this.ms = config.get("REQUEST_TIMEOUT_MS");
  }

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    if (context.getType() !== "http") return next.handle();
    return next.handle().pipe(
      timeout(this.ms),
      catchError((err: unknown) =>
        throwError(() =>
          err instanceof TimeoutError ? new RequestTimeoutException("Request timed out") : err,
        ),
      ),
    );
  }
}
