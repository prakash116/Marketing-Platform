import {
  type ApplicantActionInput,
  type BusinessJobListQuery,
  type CreateJobInput,
  type UpdateJobInput,
  type ApplicantListQuery,
  type BulkInviteInput,
  type InviteCreatorInput,
  type ReviewDeliveryInput,
  UserRole,
  applicantActionSchema,
  businessJobListQuerySchema,
  createJobSchema,
  updateJobSchema,
  applicantListQuerySchema,
  bulkInviteSchema,
  inviteCreatorSchema,
  reviewDeliverySchema,
} from "@aurevia/shared";
import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
} from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { CurrentUser, Roles } from "../../common/decorators";
import { ZodValidationPipe } from "../../common/pipes/zod-validation.pipe";
import { ApiZodBody, ApiZodQuery } from "../../common/swagger/zod-openapi";
import { idParam } from "../media/media.controller";
import { BusinessJobsService } from "./business-jobs.service";

@ApiTags("Business Jobs")
@ApiBearerAuth()
@Roles(UserRole.BUSINESS)
@Controller("business")
export class BusinessJobsController {
  constructor(private readonly businessJobs: BusinessJobsService) {}

  @Post("jobs")
  @ApiZodBody(createJobSchema)
  @ApiOperation({ summary: "Post a new job (OPEN, or DRAFT with saveAsDraft)" })
  create(
    @CurrentUser("id") userId: string,
    @Body(new ZodValidationPipe(createJobSchema)) body: CreateJobInput,
  ) {
    return this.businessJobs.create(userId, body);
  }

  @Get("jobs")
  @ApiZodQuery(businessJobListQuerySchema)
  @ApiOperation({ summary: "My posted jobs, with applicant counts" })
  listMine(
    @CurrentUser("id") userId: string,
    @Query(new ZodValidationPipe(businessJobListQuerySchema)) query: BusinessJobListQuery,
  ) {
    return this.businessJobs.listMine(userId, query);
  }

  @Get("jobs/counts")
  @ApiOperation({ summary: "How many of my jobs are in each tab (open / draft / closed)" })
  counts(@CurrentUser("id") userId: string) {
    return this.businessJobs.counts(userId);
  }

  @Patch("jobs/:id")
  @ApiZodBody(updateJobSchema)
  @ApiOperation({ summary: "Edit a job (only while nobody is hired)" })
  update(
    @CurrentUser("id") userId: string,
    @Param("id", idParam) id: string,
    @Body(new ZodValidationPipe(updateJobSchema)) body: UpdateJobInput,
  ) {
    return this.businessJobs.update(userId, id, body);
  }

  @Post("jobs/:id/publish")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Publish a draft job" })
  publish(@CurrentUser("id") userId: string, @Param("id", idParam) id: string) {
    return this.businessJobs.publish(userId, id);
  }

  @Post("jobs/:id/duplicate")
  @ApiOperation({ summary: "Duplicate a job as a new draft" })
  duplicate(@CurrentUser("id") userId: string, @Param("id", idParam) id: string) {
    return this.businessJobs.duplicate(userId, id);
  }

  @Post("jobs/:id/cancel")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Cancel a job nobody was hired for" })
  async cancel(@CurrentUser("id") userId: string, @Param("id", idParam) id: string) {
    await this.businessJobs.cancel(userId, id);
    return { success: true };
  }

  @Get("jobs/:id")
  @ApiOperation({ summary: "One of my jobs, full detail (ownership-scoped)" })
  getDetail(@CurrentUser("id") userId: string, @Param("id", idParam) id: string) {
    return this.businessJobs.getDetail(userId, id);
  }

  @Post("jobs/:id/close")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Close a job to new applications" })
  async close(@CurrentUser("id") userId: string, @Param("id", idParam) id: string) {
    await this.businessJobs.close(userId, id);
    return { success: true };
  }

  @Get("jobs/:id/applicants")
  @ApiZodQuery(applicantListQuerySchema)
  @ApiOperation({ summary: "Applicants for one of my jobs (sortable)" })
  applicants(
    @CurrentUser("id") userId: string,
    @Param("id", idParam) id: string,
    @Query(new ZodValidationPipe(applicantListQuerySchema)) query: ApplicantListQuery,
  ) {
    return this.businessJobs.applicants(userId, id, query);
  }

  @Post("jobs/:id/applicants/:applicationId")
  @HttpCode(HttpStatus.OK)
  @ApiZodBody(applicantActionSchema)
  @ApiOperation({ summary: "Shortlist, reject or hire an applicant" })
  async actOnApplicant(
    @CurrentUser("id") userId: string,
    @Param("id", idParam) jobId: string,
    @Param("applicationId", idParam) applicationId: string,
    @Body(new ZodValidationPipe(applicantActionSchema)) body: ApplicantActionInput,
  ) {
    await this.businessJobs.actOnApplicant(userId, jobId, applicationId, body);
    return { success: true };
  }

  @Post("jobs/:id/invites/bulk")
  @HttpCode(HttpStatus.OK)
  @ApiZodBody(bulkInviteSchema)
  @ApiOperation({
    summary: "Invite many creators to an open job (e.g. a shortlist)",
    description: "Skips creators who already applied or hold a pending invite; reports each id.",
  })
  inviteMany(
    @CurrentUser("id") userId: string,
    @Param("id", idParam) id: string,
    @Body(new ZodValidationPipe(bulkInviteSchema)) body: BulkInviteInput,
  ) {
    return this.businessJobs.inviteMany(userId, id, body);
  }

  @Post("jobs/:id/invites")
  @HttpCode(HttpStatus.OK)
  @ApiZodBody(inviteCreatorSchema)
  @ApiOperation({ summary: "Invite a creator to apply (e.g. from their public profile)" })
  async invite(
    @CurrentUser("id") userId: string,
    @Param("id", idParam) id: string,
    @Body(new ZodValidationPipe(inviteCreatorSchema)) body: InviteCreatorInput,
  ) {
    await this.businessJobs.invite(userId, id, body);
    return { success: true };
  }

  @Get("jobs/:id/contracts")
  @ApiOperation({ summary: "Contracts created for one of my jobs" })
  contractsForJob(@CurrentUser("id") userId: string, @Param("id", idParam) id: string) {
    return this.businessJobs.contractsForJob(userId, id);
  }

  @Post("contracts/:id/review")
  @HttpCode(HttpStatus.OK)
  @ApiZodBody(reviewDeliverySchema)
  @ApiOperation({ summary: "Approve a delivery or request a revision (max 2 revisions)" })
  async reviewDelivery(
    @CurrentUser("id") userId: string,
    @Param("id", idParam) id: string,
    @Body(new ZodValidationPipe(reviewDeliverySchema)) body: ReviewDeliveryInput,
  ) {
    await this.businessJobs.reviewDelivery(userId, id, body);
    return { success: true };
  }
}
