import { type ExecutionContext, Injectable } from "@nestjs/common";
import { ThrottlerGuard } from "@nestjs/throttler";

/**
 * Rate limiting for HTTP routes only. Since NestJS 12 global guards also wrap WebSocket message
 * handlers, and `ThrottlerGuard` assumes an HTTP request/response pair (it reads headers and
 * writes `X-RateLimit-*`), so on a socket it throws and every message fails with an exception.
 * Socket handshakes are already throttled at the HTTP layer and authenticated in
 * `RealtimeGateway#handleConnection`.
 */
@Injectable()
export class HttpThrottlerGuard extends ThrottlerGuard {
  override canActivate(context: ExecutionContext): Promise<boolean> {
    if (context.getType() !== "http") return Promise.resolve(true);
    return super.canActivate(context);
  }
}
