import {
  UserRole,
  businessOnboardingStepSchema,
  businessSlugAvailableQuerySchema,
  patchBusinessProfileSchema,
  setBusinessSlugSchema,
  updateBusinessBillingSchema,
  type BusinessOnboardingStepInput,
  type PatchBusinessProfileInput,
  type SetBusinessSlugInput,
  type UpdateBusinessBillingInput,
} from "@aurevia/shared";
import { Body, Controller, Get, Patch, Put, Query } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { CurrentUser, Roles } from "../../common/decorators";
import { ZodValidationPipe } from "../../common/pipes/zod-validation.pipe";
import { ApiZodBody } from "../../common/swagger/zod-openapi";
import { BusinessProfileService } from "./business-profile.service";

@ApiTags("Businesses")
@ApiBearerAuth()
@Roles(UserRole.BUSINESS)
@Controller("businesses")
export class BusinessesController {
  constructor(private readonly profile: BusinessProfileService) {}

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
}
