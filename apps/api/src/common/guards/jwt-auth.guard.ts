import { type AccessTokenClaims } from "@aurevia/shared";
import {
  type CanActivate,
  type ExecutionContext,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { JwtService } from "@nestjs/jwt";
import { ConfigService } from "../../config/config.service";
import { type AuthenticatedRequest, IS_PUBLIC_KEY } from "../decorators";

/**
 * Global guard: every HTTP route needs a valid Bearer access token unless marked `@Public()`.
 * On `@Public()` routes a valid token is still read (so handlers can personalise), but optional.
 */
@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    // Socket.IO handshakes are authenticated in RealtimeGateway#handleConnection instead:
    // this guard only runs for HTTP routes (ws contexts never reach it as @nestjs/websockets
    // doesn't route through APP_GUARD the way HTTP controllers do).
    if (context.getType() !== "http") return true;

    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    const req = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const [scheme, token] = (req.headers.authorization ?? "").split(" ");
    const hasToken = scheme === "Bearer" && Boolean(token);

    if (!hasToken) {
      if (isPublic) return true;
      throw new UnauthorizedException("Missing access token");
    }

    try {
      const claims = await this.jwt.verifyAsync<AccessTokenClaims>(token!, {
        secret: this.config.get("JWT_ACCESS_SECRET"),
      });
      req.user = {
        id: claims.sub,
        roles: claims.roles ?? [],
        activeRole: claims.activeRole ?? null,
        sid: claims.sid,
      };
      return true;
    } catch {
      if (isPublic) return true;
      throw new UnauthorizedException("Invalid or expired access token");
    }
  }
}
