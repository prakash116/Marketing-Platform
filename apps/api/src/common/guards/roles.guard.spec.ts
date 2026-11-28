import { UserRole } from "@aurevia/shared";
import { type ExecutionContext, ForbiddenException } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { RolesGuard } from "./roles.guard";

function contextFor(user: unknown): ExecutionContext {
  return {
    getType: () => "http",
    getHandler: () => () => undefined,
    getClass: () => class {},
    switchToHttp: () => ({ getRequest: () => ({ user }) }),
  } as unknown as ExecutionContext;
}

describe("RolesGuard", () => {
  const reflector = new Reflector();
  const guard = new RolesGuard(reflector);

  it("allows routes without @Roles", () => {
    jest.spyOn(reflector, "getAllAndOverride").mockReturnValue(undefined);
    expect(guard.canActivate(contextFor(undefined))).toBe(true);
  });

  it("allows matching roles and rejects others", () => {
    jest.spyOn(reflector, "getAllAndOverride").mockReturnValue([UserRole.ADMIN]);
    expect(guard.canActivate(contextFor({ id: "u1", role: UserRole.ADMIN }))).toBe(true);
    expect(() => guard.canActivate(contextFor({ id: "u2", role: UserRole.CREATOR }))).toThrow(
      ForbiddenException,
    );
    expect(() => guard.canActivate(contextFor(undefined))).toThrow(ForbiddenException);
  });
});
