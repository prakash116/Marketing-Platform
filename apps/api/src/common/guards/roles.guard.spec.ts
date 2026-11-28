import { UserRole } from "@aurevia/shared";
import { type ExecutionContext, ForbiddenException } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { type AuthUser } from "../decorators";
import { RolesGuard, hasRole } from "./roles.guard";

function contextFor(user: AuthUser | undefined): ExecutionContext {
  return {
    getType: () => "http",
    getHandler: () => () => undefined,
    getClass: () => class {},
    switchToHttp: () => ({ getRequest: () => ({ user }) }),
  } as unknown as ExecutionContext;
}

const user = (roles: UserRole[], activeRole: UserRole | null): AuthUser => ({
  id: "u1",
  roles,
  activeRole,
  sid: "s1",
});

describe("RolesGuard", () => {
  const reflector = new Reflector();
  const guard = new RolesGuard(reflector);

  it("allows routes without @Roles", () => {
    jest.spyOn(reflector, "getAllAndOverride").mockReturnValue(undefined);
    expect(guard.canActivate(contextFor(undefined))).toBe(true);
  });

  it("requires CREATOR to be the active role", () => {
    jest.spyOn(reflector, "getAllAndOverride").mockReturnValue([UserRole.CREATOR]);
    const both = [UserRole.CREATOR, UserRole.BUSINESS];
    expect(guard.canActivate(contextFor(user(both, UserRole.CREATOR)))).toBe(true);
    expect(() => guard.canActivate(contextFor(user(both, UserRole.BUSINESS)))).toThrow(
      ForbiddenException,
    );
    expect(() => guard.canActivate(contextFor(undefined))).toThrow(ForbiddenException);
  });

  it("lets ADMIN through regardless of the active role", () => {
    expect(
      hasRole(user([UserRole.ADMIN, UserRole.CREATOR], UserRole.CREATOR), UserRole.ADMIN),
    ).toBe(true);
    expect(hasRole(user([UserRole.CREATOR], UserRole.CREATOR), UserRole.ADMIN)).toBe(false);
  });
});
