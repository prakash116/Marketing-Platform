import {
  type ActiveRoleInput,
  type AddRoleInput,
  activeRoleSchema,
  addRoleSchema,
  type RefreshTokenInput,
  refreshTokenSchema,
  type SendOtpInput,
  sendOtpSchema,
  type VerifyOtpInput,
  verifyOtpSchema,
} from "@aurevia/shared";
import { Body, Controller, Get, HttpCode, HttpStatus, Post } from "@nestjs/common";
import { Throttle } from "@nestjs/throttler";
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from "@nestjs/swagger";
import { type AuthUser, CurrentUser, Public } from "../../common/decorators";
import { ZodValidationPipe } from "../../common/pipes/zod-validation.pipe";
import { ApiZodBody } from "../../common/swagger/zod-openapi";
import { Meta, type RequestMeta } from "../../common/utils/request-meta";
import { AuthService } from "./auth.service";

@ApiTags("Auth")
@Controller("auth")
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Public()
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post("otp/send")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Send a login OTP",
    description:
      "Limits: 1 per 30 s and 5 per hour per phone, 20 per hour per IP. With OTP_PROVIDER=static only OTP_TEST_PHONES work.",
  })
  @ApiZodBody(sendOtpSchema)
  @ApiResponse({ status: 429, description: "OTP_RATE_LIMITED or OTP_BLOCKED" })
  sendOtp(
    @Body(new ZodValidationPipe(sendOtpSchema)) body: SendOtpInput,
    @Meta() meta: RequestMeta,
  ) {
    return this.auth.sendOtp(body.phone, meta);
  }

  @Public()
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post("otp/verify")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Verify the OTP and log in (creates the user on first login)",
    description: "5 wrong codes block the phone for 15 minutes.",
  })
  @ApiZodBody(verifyOtpSchema)
  verifyOtp(
    @Body(new ZodValidationPipe(verifyOtpSchema)) body: VerifyOtpInput,
    @Meta() meta: RequestMeta,
  ) {
    return this.auth.verifyOtp(body.phone, body.code, meta);
  }

  @Public()
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  @Post("refresh")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Rotate the refresh token",
    description: "Reusing an old refresh token revokes all sessions of the user.",
  })
  @ApiZodBody(refreshTokenSchema)
  refresh(
    @Body(new ZodValidationPipe(refreshTokenSchema)) body: RefreshTokenInput,
    @Meta() meta: RequestMeta,
  ) {
    return this.auth.refresh(body.refreshToken, meta);
  }

  @Post("logout")
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({ summary: "Revoke the current session (refresh token)" })
  logout(@CurrentUser() user: AuthUser, @Meta() meta: RequestMeta) {
    return this.auth.logout(user, meta);
  }

  @Post("logout-all")
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({ summary: "Revoke every session of the current user (all devices)" })
  logoutAll(@CurrentUser() user: AuthUser, @Meta() meta: RequestMeta) {
    return this.auth.logoutAll(user, meta);
  }

  @Get("me")
  @ApiBearerAuth()
  @ApiOperation({ summary: "Current user with roles, activeRole and existing profiles" })
  me(@CurrentUser("id") userId: string) {
    return this.auth.me(userId);
  }

  @Post("roles")
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({
    summary: "Add CREATOR or BUSINESS to the user and switch to it",
    description: "Creates the empty profile for the role. ADMIN → 403. Returns a new access token.",
  })
  @ApiZodBody(addRoleSchema)
  addRole(
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(addRoleSchema)) body: AddRoleInput,
    @Meta() meta: RequestMeta,
  ) {
    return this.auth.addRole(user, body.role, meta);
  }

  @Post("active-role")
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({
    summary: "Switch the active role (must be one of the user's roles)",
    description: "Returns a new access token with the new activeRole.",
  })
  @ApiZodBody(activeRoleSchema)
  setActiveRole(
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(activeRoleSchema)) body: ActiveRoleInput,
    @Meta() meta: RequestMeta,
  ) {
    return this.auth.setActiveRole(user, body.role, meta);
  }
}
