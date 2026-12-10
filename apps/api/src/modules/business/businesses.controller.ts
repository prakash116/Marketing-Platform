import {
  UserRole,
  deleteBusinessSchema,
  type DeleteBusinessInput,
  businessOnboardingStepSchema,
  businessSlugAvailableQuerySchema,
  patchBusinessProfileSchema,
  submitBusinessVerificationSchema,
  setBusinessSlugSchema,
  updateBusinessBillingSchema,
  type BusinessOnboardingStepInput,
  type PatchBusinessProfileInput,
  type SetBusinessSlugInput,
  type SubmitBusinessVerificationInput,
  type UpdateBusinessBillingInput,
} from "@aurevia/shared";
import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Patch,
  Post,
  Put,
  Query,
} from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { CurrentUser, Roles } from "../../common/decorators";
import { ZodValidationPipe } from "../../common/pipes/zod-validation.pipe";
import { ApiZodBody } from "../../common/swagger/zod-openapi";
import { BusinessDeletionService } from "./business-deletion.service";
import { BusinessProfileService } from "./business-profile.service";
import { BusinessVerificationService } from "./business-verification.service";

@ApiTags("Businesses")
@ApiBearerAuth()
@Roles(UserRole.BUSINESS)
@Controller("businesses")
export class BusinessesController {
  constructor(
    private readonly profile: BusinessProfileService,
    private readonly verification: BusinessVerificationService,
    private readonly deletion: BusinessDeletionService,
  ) {}

  @Get("me/deletion")
  @ApiOperation({ summary: "Can this business be deleted? Blockers and restore window" })
  deletionStatus(@CurrentUser("id") userId: string) {
    return this.deletion.status(userId);
  }

  @Delete("me")
  @HttpCode(HttpStatus.OK)
  @ApiZodBody(deleteBusinessSchema)
  @ApiOperation({
    summary:
      "Soft-delete the business (30-day restore); blocked by hires, active contracts or pending payments",
  })
  remove(
    @CurrentUser("id") userId: string,
    @Body(new ZodValidationPipe(deleteBusinessSchema)) body: DeleteBusinessInput,
  ) {
    return this.deletion.softDelete(userId, body);
  }

  @Post("me/restore")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Restore a soft-deleted business within 30 days" })
  restore(@CurrentUser("id") userId: string) {
    return this.deletion.restore(userId);
  }

  @Get("me")
  @ApiOperation({ summary: "Own business profile (full view)" })
  me(@CurrentUser("id") userId: string) {
    return this.profile.getMe(userId);
  }

  @Patch("me")
  @ApiZodBody(patchBusinessProfileSchema)
  @ApiOperation({ summary: "Update profile fields (partial)" })
  patch(
    @CurrentUser("id") userId: string,
    @Body(new ZodValidationPipe(patchBusinessProfileSchema)) body: PatchBusinessProfileInput,
  ) {
    return this.profile.patchMe(userId, body);
  }

  @Get("slug-available")
  @ApiOperation({ summary: "Is this public-profile slug free?" })
  slugAvailable(
    @CurrentUser("id") userId: string,
    @Query(new ZodValidationPipe(businessSlugAvailableQuerySchema)) query: { s: string },
  ) {
    return this.profile.slugAvailable(query.s, userId);
  }

  @Get("me/slug-suggestion")
  @ApiOperation({ summary: "Suggest a free slug from the business name" })
  suggestSlug(@CurrentUser("id") userId: string) {
    return this.profile.suggestSlug(userId);
  }

  @Put("me/slug")
  @ApiZodBody(setBusinessSlugSchema)
  @ApiOperation({ summary: "Set the public-profile slug (once per 30 days)" })
  setSlug(
    @CurrentUser("id") userId: string,
    @Body(new ZodValidationPipe(setBusinessSlugSchema)) body: SetBusinessSlugInput,
  ) {
    return this.profile.setSlug(userId, body.slug);
  }

  @Put("me/onboarding-step")
  @ApiZodBody(businessOnboardingStepSchema)
  @ApiOperation({ summary: "Advance the onboarding wizard" })
  setOnboardingStep(
    @CurrentUser("id") userId: string,
    @Body(new ZodValidationPipe(businessOnboardingStepSchema)) body: BusinessOnboardingStepInput,
  ) {
    return this.profile.setOnboardingStep(userId, body);
  }

  @Get("me/billing")
  @ApiOperation({ summary: "Billing details (private; invoices only)" })
  billing(@CurrentUser("id") userId: string) {
    return this.profile.getBilling(userId);
  }

  @Put("me/billing")
  @ApiZodBody(updateBusinessBillingSchema)
  @ApiOperation({ summary: "Update billing details" })
  putBilling(
    @CurrentUser("id") userId: string,
    @Body(new ZodValidationPipe(updateBusinessBillingSchema)) body: UpdateBusinessBillingInput,
  ) {
    return this.profile.putBilling(userId, body);
  }

  @Get("me/verification")
  @ApiOperation({ summary: "Verification status + rejection reason" })
  getVerification(@CurrentUser("id") userId: string) {
    return this.verification.get(userId);
  }

  @Post("me/verification")
  @ApiZodBody(submitBusinessVerificationSchema)
  @ApiOperation({ summary: "Submit GST certificate or registration proof (1-3 private files)" })
  submitVerification(
    @CurrentUser("id") userId: string,
    @Body(new ZodValidationPipe(submitBusinessVerificationSchema))
    body: SubmitBusinessVerificationInput,
  ) {
    return this.verification.submit(userId, body);
  }
}
