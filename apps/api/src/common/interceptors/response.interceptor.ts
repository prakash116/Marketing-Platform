import { type ApiSuccess } from "@aurevia/shared";
import {
  type CallHandler,
  type ExecutionContext,
  Injectable,
  type NestInterceptor,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { type Observable, map } from "rxjs";
import { SKIP_ENVELOPE_KEY } from "../decorators";
import { Paginated } from "../utils/pagination";

/** Wraps every successful HTTP response as `{ success: true, data, meta? }`. */
@Injectable()
export class ResponseInterceptor implements NestInterceptor {
  constructor(private readonly reflector: Reflector) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    if (context.getType() !== "http") return next.handle();
    const skip = this.reflector.getAllAndOverride<boolean>(SKIP_ENVELOPE_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (skip) return next.handle();

    return next.handle().pipe(
      map((value: unknown): ApiSuccess<unknown> => {
        if (value instanceof Paginated) {
          const page = value as Paginated<unknown>;
          return { success: true, data: page.items, meta: { ...page.meta } };
        }
        return { success: true, data: value ?? null };
      }),
    );
  }
}
