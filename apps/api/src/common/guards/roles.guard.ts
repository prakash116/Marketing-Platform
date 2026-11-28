import { type UserRole } from "@aurevia/shared";
import {
  type CanActivate,
  type ExecutionContext,
  ForbiddenException,
  Injectable,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { type AuthenticatedRequest, type AuthUser, ROLES_KEY } from "../decorators";

/** Enforces `@Roles(...)`. Runs after `JwtAuthGuard`, so `req.user` is set on protected routes. */
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    if (context.getType() !== "http") return true;
    const roles = this.reflector.getAllAndOverride<UserRole[] | undefined>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!roles || roles.length === 0) return true;

    const user = context.switchToHttp().getRequest<AuthenticatedRequest>().user;
    if (!user || !roles.some((role) => hasRole(user, role))) {
      throw new ForbiddenException("You do not have access to this resource");
    }
    return true;
  }
}

/** ADMIN: must be among the user's roles. CREATOR/BUSINESS: must also be the active role. */
export function hasRole(user: AuthUser, role: UserRole): boolean {
  if (!user.roles.includes(role)) return false;
  return role === "ADMIN" || user.activeRole === role;
}
