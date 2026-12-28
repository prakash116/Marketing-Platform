import {
  UserRole,
  ReviewAction,
  businessContractListQuerySchema,
  cuidSchema,
  raiseDisputeSchema,
  requestRevisionSchema,
  type BusinessContractListQuery,
  type RaiseDisputeInput,
  type RequestRevisionInput,
} from "@aurevia/shared";
import { Body, Controller, Get, HttpCode, HttpStatus, Param, Post, Query } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { CurrentUser, Roles } from "../../common/decorators";
import { ZodValidationPipe } from "../../common/pipes/zod-validation.pipe";
import { ApiZodBody, ApiZodQuery } from "../../common/swagger/zod-openapi";
import { idParam } from "../media/media.controller";
import { z } from "zod";
import { BusinessJobsService } from "./business-jobs.service";

const contractSummaryQuerySchema = z.object({ creatorId: cuidSchema.optional() });

/** T8: the business side of contracts, at the brief's paths. */
@ApiTags("Business Contracts")
@ApiBearerAuth()
@Roles(UserRole.BUSINESS)
@Controller()
export class BusinessContractsController {
  constructor(private readonly businessJobs: BusinessJobsService) {}

  @Get("businesses/me/contracts")
  @ApiZodQuery(businessContractListQuerySchema)
  @ApiOperation({ summary: "All my contracts across jobs and offers" })
  list(
    @CurrentUser("id") userId: string,
    @Query(new ZodValidationPipe(businessContractListQuerySchema)) query: BusinessContractListQuery,
  ) {
    return this.businessJobs.listContracts(userId, query);
  }

  @Get("businesses/me/contracts/summary")
  @ApiZodQuery(contractSummaryQuerySchema)
  @ApiOperation({
    summary: "Contract counts per tab (optionally for one creator) and the creators",
  })
  summary(
    @CurrentUser("id") userId: string,
    @Query(new ZodValidationPipe(contractSummaryQuerySchema)) query: { creatorId?: string },
  ) {
    return this.businessJobs.contractSummary(userId, query.creatorId);
  }

  @Post("contracts/:id/approve")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Approve the latest delivery" })
  async approve(@CurrentUser("id") userId: string, @Param("id", idParam) id: string) {
    await this.businessJobs.reviewDelivery(userId, id, { action: ReviewAction.APPROVE });
    return { success: true };
  }

  @Post("contracts/:id/request-revision")
  @HttpCode(HttpStatus.OK)
  @ApiZodBody(requestRevisionSchema)
  @ApiOperation({ summary: "Request a revision (feedback required, max 2)" })
  async requestRevision(
    @CurrentUser("id") userId: string,
    @Param("id", idParam) id: string,
    @Body(new ZodValidationPipe(requestRevisionSchema)) body: RequestRevisionInput,
  ) {
    await this.businessJobs.reviewDelivery(userId, id, {
      action: ReviewAction.REQUEST_REVISION,
      feedback: body.feedback,
    });
    return { success: true };
  }

  @Post("contracts/:id/cancel")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Cancel a contract before payment" })
  async cancel(@CurrentUser("id") userId: string, @Param("id", idParam) id: string) {
    await this.businessJobs.cancelContract(userId, id);
    return { success: true };
  }

  @Post("contracts/:id/dispute")
  @HttpCode(HttpStatus.OK)
  @ApiZodBody(raiseDisputeSchema)
  @ApiOperation({
    summary: "Raise a dispute: the contract goes on hold until an admin resolves it",
  })
  async dispute(
    @CurrentUser("id") userId: string,
    @Param("id", idParam) id: string,
    @Body(new ZodValidationPipe(raiseDisputeSchema)) body: RaiseDisputeInput,
  ) {
    await this.businessJobs.raiseDispute(userId, id, body);
    return { success: true };
  }
}
