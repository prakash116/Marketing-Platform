import {
  type RequestEmailChangeInput,
  requestEmailChangeSchema,
  type UpdateAccountInput,
  updateAccountSchema,
  type VerifyEmailChangeInput,
  verifyEmailChangeSchema,
} from "@aurevia/shared";
import { Body, Controller, HttpCode, HttpStatus, Patch, Post } from "@nestjs/common";
import { Throttle } from "@nestjs/throttler";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { CurrentUser } from "../../common/decorators";
import { ZodValidationPipe } from "../../common/pipes/zod-validation.pipe";
import { ApiZodBody } from "../../common/swagger/zod-openapi";
import { Meta, type RequestMeta } from "../../common/utils/request-meta";
import { AccountService } from "./account.service";

/** Settings → Account: name and a verified email (the phone number is the login and fixed). */
@ApiTags("Auth")
@ApiBearerAuth()
@Controller("auth/me")
export class AccountController {
  constructor(private readonly account: AccountService) {}

  @Patch()
  @ApiOperation({ summary: "Update my display name" })
  @ApiZodBody(updateAccountSchema)
  update(
    @CurrentUser("id") userId: string,
    @Body(new ZodValidationPipe(updateAccountSchema)) body: UpdateAccountInput,
  ) {
    return this.account.updateName(userId, body.name);
  }

  @Post("email")
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Send a 6-digit code to a new email",
    description: "The email is saved only after POST auth/me/email/verify with the code.",
  })
  @ApiZodBody(requestEmailChangeSchema)
  requestEmail(
    @CurrentUser("id") userId: string,
    @Body(new ZodValidationPipe(requestEmailChangeSchema)) body: RequestEmailChangeInput,
    @Meta() meta: RequestMeta,
  ) {
    return this.account.requestEmailChange(userId, body.email, meta);
  }

  @Post("email/verify")
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Confirm the new email with the mailed code" })
  @ApiZodBody(verifyEmailChangeSchema)
  verifyEmail(
    @CurrentUser("id") userId: string,
    @Body(new ZodValidationPipe(verifyEmailChangeSchema)) body: VerifyEmailChangeInput,
    @Meta() meta: RequestMeta,
  ) {
    return this.account.verifyEmailChange(userId, body.code, meta);
  }
}
