import {
  type ApplicationListQuery,
  type ApplyToJobInput,
  type ContractListQuery,
  type CursorQuery,
  type JobListQuery,
  type SubmitDeliveryInput,
  UserRole,
  applicationListQuerySchema,
  applyToJobSchema,
  contractListQuerySchema,
  cursorQuerySchema,
  jobListQuerySchema,
  submitDeliverySchema,
  postContractUpdateSchema,
  type PostContractUpdateInput,
} from "@aurevia/shared";
import { Body, Controller, Get, HttpCode, HttpStatus, Param, Post, Query } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { type AuthUser, CurrentUser, Roles } from "../../common/decorators";
import { ZodValidationPipe } from "../../common/pipes/zod-validation.pipe";
import { ApiZodBody, ApiZodQuery } from "../../common/swagger/zod-openapi";
import { idParam } from "../media/media.controller";
import { BusinessJobsService } from "./business-jobs.service";
import { Meta, type RequestMeta } from "../../common/utils/request-meta";
import { JobStatsService } from "./job-stats.service";
import { JobsService } from "./jobs.service";

@ApiTags("Jobs")
@ApiBearerAuth()
@Roles(UserRole.CREATOR)
@Controller()
export class JobsController {
  constructor(
    private readonly jobs: JobsService,
    private readonly businessJobs: BusinessJobsService,
    private readonly stats: JobStatsService,
  ) {}

  @Get("jobs")
  @ApiZodQuery(jobListQuerySchema)
  @ApiOperation({ summary: "Open jobs matching the filters, newest first by default" })
  list(@Query(new ZodValidationPipe(jobListQuerySchema)) query: JobListQuery) {
    return this.jobs.listOpen(query);
  }

  @Get("jobs/:id")
  @ApiOperation({ summary: "Job detail, with myApplication if one exists" })
  async detail(
    @CurrentUser("id") userId: string,
    @Param("id", idParam) id: string,
    @Meta() meta: RequestMeta,
  ) {
    const job = await this.jobs.getDetail(id, userId);
    await this.stats.recordView(id, meta, userId);
    return job;
  }

  @Post("jobs/:id/apply")
  @HttpCode(HttpStatus.OK)
  @ApiZodBody(applyToJobSchema)
  @ApiOperation({ summary: "Apply to an open job" })
  apply(
    @CurrentUser("id") userId: string,
    @Param("id", idParam) id: string,
    @Body(new ZodValidationPipe(applyToJobSchema)) body: ApplyToJobInput,
  ) {
    return this.jobs.apply(userId, id, body);
  }

  @Post("applications/:id/withdraw")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Withdraw an application while it is still APPLIED" })
  async withdraw(@CurrentUser("id") userId: string, @Param("id", idParam) id: string) {
    await this.jobs.withdraw(userId, id);
    return { success: true };
  }

  @Get("creators/me/applications")
  @ApiZodQuery(applicationListQuerySchema)
  @ApiOperation({ summary: "My job applications" })
  myApplications(
    @CurrentUser("id") userId: string,
    @Query(new ZodValidationPipe(applicationListQuerySchema)) query: ApplicationListQuery,
  ) {
    return this.jobs.myApplications(userId, query);
  }

  @Get("creators/me/invites")
  @ApiZodQuery(cursorQuerySchema)
  @ApiOperation({ summary: "Job invites sent to me" })
  myInvites(
    @CurrentUser("id") userId: string,
    @Query(new ZodValidationPipe(cursorQuerySchema)) query: CursorQuery,
  ) {
    return this.jobs.myInvites(userId, query);
  }

  @Post("invites/:id/accept")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Accept an invite (moves the application to SHORTLISTED)" })
  async acceptInvite(@CurrentUser("id") userId: string, @Param("id", idParam) id: string) {
    await this.jobs.acceptInvite(userId, id);
    return { success: true };
  }

  @Post("invites/:id/decline")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Decline an invite" })
  async declineInvite(@CurrentUser("id") userId: string, @Param("id", idParam) id: string) {
    await this.jobs.declineInvite(userId, id);
    return { success: true };
  }

  @Get("creators/me/contracts")
  @ApiZodQuery(contractListQuerySchema)
  @ApiOperation({
    summary: "My active/past contracts",
    description: "?status= filters by ContractStatus.",
  })
  myContracts(
    @CurrentUser("id") userId: string,
    @Query(new ZodValidationPipe(contractListQuerySchema)) query: ContractListQuery,
  ) {
    return this.jobs.myContracts(userId, query);
  }

  /** The only route on this controller a business may also call: a contract belongs to both
   *  sides, so both need to read it. */
  @Get("contracts/:id")
  @Roles(UserRole.CREATOR, UserRole.BUSINESS)
  @ApiOperation({ summary: "Contract detail with its status timeline" })
  getContract(@CurrentUser() user: AuthUser, @Param("id", idParam) id: string) {
    return user.activeRole === UserRole.BUSINESS
      ? this.businessJobs.getContractForBusiness(user.id, id)
      : this.jobs.getContractForCreator(user.id, id);
  }

  @Post("contracts/:id/updates")
  @ApiZodBody(postContractUpdateSchema)
  @ApiOperation({ summary: "Post a progress update while the work is in progress" })
  postUpdate(
    @CurrentUser("id") userId: string,
    @Param("id", idParam) id: string,
    @Body(new ZodValidationPipe(postContractUpdateSchema)) body: PostContractUpdateInput,
  ) {
    return this.jobs.postUpdate(userId, id, body);
  }

  @Post("contracts/:id/deliveries")
  @ApiZodBody(submitDeliverySchema)
  @ApiOperation({ summary: "Submit work for a contract (only while ACTIVE or REVISION_REQUESTED)" })
  submitDelivery(
    @CurrentUser("id") userId: string,
    @Param("id", idParam) id: string,
    @Body(new ZodValidationPipe(submitDeliverySchema)) body: SubmitDeliveryInput,
  ) {
    return this.jobs.submitDelivery(userId, id, body);
  }
}
