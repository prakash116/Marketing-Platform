import {
  type CallHandler,
  type ExecutionContext,
  Injectable,
  Logger,
  type NestInterceptor,
} from "@nestjs/common";
import { type Observable, tap } from "rxjs";

/**
 * Debug-level timing per handler (`HealthController.live 2ms`). Access logs themselves come from
 * pino-http, which already carries the requestId. Request bodies are never logged.
 */
@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger("Handler");

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const name = `${context.getClass().name}.${context.getHandler().name}`;
    const started = performance.now();
    return next.handle().pipe(
      tap({
        next: () => this.logger.debug(`${name} ${Math.round(performance.now() - started)}ms`),
        error: () =>
          this.logger.debug(`${name} failed ${Math.round(performance.now() - started)}ms`),
      }),
    );
  }
}
