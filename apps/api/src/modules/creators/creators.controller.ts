import {
  type CreatePlatformInput,
  type CreateSampleInput,
  type IdsInput,
  type OnboardingStepInput,
  type PayoutInput,
  type RatesInput,
  type SetUsernameInput,
  type UpdateCreatorInput,
  type UpdatePlatformInput,
  UserRole,
  type VerificationRequestInput,
  createPlatformSchema,
  createSampleSchema,
  creatorCategoriesSchema,
  creatorTypesSchema,
  onboardingStepSchema,
  payoutSchema,
  ratesSchema,
  sampleOrderSchema,
  setUsernameSchema,
  updateCreatorSchema,
  type UpdatePortfolioProfileInput,
  updatePortfolioProfileSchema,
  updatePlatformSchema,
  updateSampleSchema,
  usernameQuerySchema,
  verificationRequestSchema,
} from "@aurevia/shared";
import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Put,
  Query,
} from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { CurrentUser, Roles } from "../../common/decorators";
import { ZodValidationPipe } from "../../common/pipes/zod-validation.pipe";
import { ApiZodBody, ApiZodQuery } from "../../common/swagger/zod-openapi";
import { Meta, type RequestMeta } from "../../common/utils/request-meta";
import { idParam } from "../media/media.controller";
import { CreatorsService } from "./creators.service";

const pipe = <S extends Parameters<typeof ApiZodBody>[0]>(schema: S) =>
  new ZodValidationPipe(schema);

@ApiTags("Creators")
@ApiBearerAuth()
@Roles(UserRole.CREATOR)
@Controller("creators")
export class CreatorsController {
  constructor(private readonly creators: CreatorsService) {}

  @Get("me")
  @ApiOperation({
    summary: "Own full profile",
    description:
      "Platforms, types, categories, rates, samples, payout (PAN masked), verification, completion and onboarding step.",
  })
  me(@CurrentUser("id") userId: string) {
    return this.creators.getMe(userId);
  }

  @Patch("me")
  @ApiOperation({
    summary: "Update basic info (display name, bio, city, languages, avatar, cover, gender, DOB)",
  })
  @ApiZodBody(updateCreatorSchema)
  update(
    @CurrentUser("id") userId: string,
    @Body(pipe(updateCreatorSchema)) body: UpdateCreatorInput,
  ) {
    return this.creators.updateBasic(userId, body);
  }

  @Patch("me/portfolio-profile")
  @ApiOperation({ summary: "Portfolio hero/about: headline, availability, work modes, audience" })
  @ApiZodBody(updatePortfolioProfileSchema)
  updatePortfolioProfile(
    @CurrentUser("id") userId: string,
    @Body(pipe(updatePortfolioProfileSchema)) body: UpdatePortfolioProfileInput,
  ) {
    return this.creators.updatePortfolioProfile(userId, body);
  }

  @Get("username-available")
  @ApiOperation({
    summary: "Check a username",
    description:
      "Returns { available, reason?, suggestion? }. Reserved words (admin, api, www, …) are blocked.",
  })
  @ApiZodQuery(usernameQuerySchema)
  usernameAvailable(
    @CurrentUser("id") userId: string,
    @Query(pipe(usernameQuerySchema)) query: { u: string },
  ) {
    return this.creators.usernameAvailability(query.u, userId);
  }

  @Put("me/username")
  @ApiOperation({
    summary: "Set or change the username",
    description:
      "Free during onboarding; afterwards once every 30 days (429 USERNAME_CHANGE_TOO_SOON).",
  })
  @ApiZodBody(setUsernameSchema)
  setUsername(
    @CurrentUser("id") userId: string,
    @Body(pipe(setUsernameSchema)) body: SetUsernameInput,
    @Meta() meta: RequestMeta,
  ) {
    return this.creators.setUsername(userId, body.username, meta);
  }

  @Put("me/onboarding-step")
  @ApiOperation({ summary: "Save onboarding wizard progress (0–6; 6 = finished)" })
  @ApiZodBody(onboardingStepSchema)
  onboardingStep(
    @CurrentUser("id") userId: string,
    @Body(pipe(onboardingStepSchema)) body: OnboardingStepInput,
  ) {
    return this.creators.setOnboardingStep(userId, body.step);
  }

  // ---------- platforms ----------

  @Post("me/platforms")
  @ApiOperation({ summary: "Add a social platform (recomputes total followers; one is primary)" })
  @ApiZodBody(createPlatformSchema)
  addPlatform(
    @CurrentUser("id") userId: string,
    @Body(pipe(createPlatformSchema)) body: CreatePlatformInput,
  ) {
    return this.creators.addPlatform(userId, body);
  }

  @Patch("me/platforms/:id")
  @ApiOperation({ summary: "Update a platform" })
  @ApiZodBody(updatePlatformSchema)
  updatePlatform(
    @CurrentUser("id") userId: string,
    @Param("id", idParam) id: string,
    @Body(pipe(updatePlatformSchema)) body: UpdatePlatformInput,
  ) {
    return this.creators.updatePlatform(userId, id, body);
  }

  @Delete("me/platforms/:id")
  @ApiOperation({ summary: "Remove a platform" })
  deletePlatform(@CurrentUser("id") userId: string, @Param("id", idParam) id: string) {
    return this.creators.deletePlatform(userId, id);
  }

  // ---------- types / categories ----------

  @Put("me/types")
  @ApiOperation({ summary: "Set creator types (max 5)" })
  @ApiZodBody(creatorTypesSchema)
  setTypes(@CurrentUser("id") userId: string, @Body(pipe(creatorTypesSchema)) body: IdsInput) {
    return this.creators.setTypes(userId, body.ids);
  }

  @Put("me/categories")
  @ApiOperation({ summary: "Set categories / niche (max 5)" })
  @ApiZodBody(creatorCategoriesSchema)
  setCategories(
    @CurrentUser("id") userId: string,
    @Body(pipe(creatorCategoriesSchema)) body: IdsInput,
  ) {
    return this.creators.setCategories(userId, body.ids);
  }

  // ---------- rates ----------

  @Put("me/rates")
  @ApiOperation({ summary: "Replace the whole rate card (prices in integer paise)" })
  @ApiZodBody(ratesSchema)
  setRates(@CurrentUser("id") userId: string, @Body(pipe(ratesSchema)) body: RatesInput) {
    return this.creators.setRates(userId, body);
  }

  // ---------- samples ----------

  @Post("me/samples")
  @ApiOperation({
    summary: "Add a work sample (max 12)",
    description:
      "IMAGE: { mediaId } from /media (purpose SAMPLE). LINK: an Instagram/YouTube/… URL (platform auto-detected).",
  })
  @ApiZodBody(createSampleSchema)
  addSample(
    @CurrentUser("id") userId: string,
    @Body(pipe(createSampleSchema)) body: CreateSampleInput,
  ) {
    return this.creators.addSample(userId, body);
  }

  @Put("me/samples/order")
  @ApiOperation({ summary: "Reorder samples ({ ids } in the new order, all of them)" })
  @ApiZodBody(sampleOrderSchema)
  reorderSamples(@CurrentUser("id") userId: string, @Body(pipe(sampleOrderSchema)) body: IdsInput) {
    return this.creators.reorderSamples(userId, body.ids);
  }

  @Patch("me/samples/:id")
  @ApiOperation({ summary: "Edit a sample title" })
  @ApiZodBody(updateSampleSchema)
  updateSample(
    @CurrentUser("id") userId: string,
    @Param("id", idParam) id: string,
    @Body(pipe(updateSampleSchema)) body: { title: string | null },
  ) {
    return this.creators.updateSample(userId, id, body.title);
  }

  @Delete("me/samples/:id")
  @ApiOperation({ summary: "Remove a sample" })
  deleteSample(@CurrentUser("id") userId: string, @Param("id", idParam) id: string) {
    return this.creators.deleteSample(userId, id);
  }

  // ---------- payout ----------

  @Get("me/payout")
  @ApiOperation({ summary: "Payout details (PAN masked as ABCDE****F), or null" })
  getPayout(@CurrentUser("id") userId: string) {
    return this.creators.getPayout(userId);
  }

  @Put("me/payout")
  @ApiOperation({
    summary: "Save payout details (UPI, PAN encrypted at rest, legal name, optional GSTIN)",
  })
  @ApiZodBody(payoutSchema)
  setPayout(
    @CurrentUser("id") userId: string,
    @Body(pipe(payoutSchema)) body: PayoutInput,
    @Meta() meta: RequestMeta,
  ) {
    return this.creators.setPayout(userId, body, meta);
  }

  // ---------- verification ----------

  @Post("me/verification")
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: "Request verification with 1–3 screenshots",
    description:
      "Screenshot media must be uploaded with purpose VERIFICATION. Only one PENDING request at a time.",
  })
  @ApiZodBody(verificationRequestSchema)
  requestVerification(
    @CurrentUser("id") userId: string,
    @Body(pipe(verificationRequestSchema)) body: VerificationRequestInput,
    @Meta() meta: RequestMeta,
  ) {
    return this.creators.requestVerification(userId, body, meta);
  }

  @Get("me/verification")
  @ApiOperation({ summary: "Latest verification request (status + reason), or null" })
  getVerification(@CurrentUser("id") userId: string) {
    return this.creators.getVerification(userId);
  }

  // Dashboard: GET /creators/me/dashboard moved to DashboardController once Jobs, Chat,
  // Notifications and ProfileViews existed to aggregate (see modules/dashboard).
}
