import { type UserRole } from "@aurevia/shared";
import { createParamDecorator, type ExecutionContext, SetMetadata } from "@nestjs/common";
import { type Request } from "express";

export const IS_PUBLIC_KEY = "isPublic";
export const ROLES_KEY = "roles";
export const SKIP_ENVELOPE_KEY = "skipEnvelope";

/** Authenticated principal attached to `req.user` by `JwtAuthGuard`. */
export interface AuthUser {
  id: string;
  role: UserRole;
}

export type AuthenticatedRequest = Request & { user?: AuthUser };

/** Route (or controller) does not require a JWT. */
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);

/** Restrict a route to the given roles. Requires an authenticated user. */
export const Roles = (...roles: UserRole[]) => SetMetadata(ROLES_KEY, roles);

/** Return the handler result as-is instead of wrapping it in `{ success, data }`. */
export const SkipEnvelope = () => SetMetadata(SKIP_ENVELOPE_KEY, true);

/** `@CurrentUser()` → AuthUser, `@CurrentUser('id')` → the user id. */
export const CurrentUser = createParamDecorator(
  (field: keyof AuthUser | undefined, ctx: ExecutionContext) => {
    const user = ctx.switchToHttp().getRequest<AuthenticatedRequest>().user;
    return field ? user?.[field] : user;
  },
);
