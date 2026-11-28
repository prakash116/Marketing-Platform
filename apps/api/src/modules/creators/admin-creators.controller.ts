import {
  type AdminCreatorListQuery,
  type AdminCreatorStatusInput,
  type AdminVerificationActionInput,
  UserRole,
  adminCreatorListQuerySchema,
  adminCreatorStatusSchema,
  adminVerificationActionSchema,
} from "@aurevia/shared";
import { Body, Controller, Get, Param, Patch, Query } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { CurrentUser, Roles } from "../../common/decorators";
import { ZodValidationPipe } from "../../common/pipes/zod-validation.pipe";
import { ApiZodBody, ApiZodQuery } from "../../common/swagger/zod-openapi";
import { Meta, type RequestMeta } from "../../common/utils/request-meta";
import { idParam } from "../media/media.controller";
import { AdminCreatorsService } from "./admin-creators.service";

@ApiTags("Admin")
@ApiBearerAuth()
@Roles(UserRole.ADMIN)
@Controller("admin/creators")
export class AdminCreatorsController {
  constructor(private readonly admin: AdminCreatorsService) {}

  @Get()
  @ApiOperation({
    summary: "List creators",
    description:
      "Filter by status / verification, search name, username or phone. Pending verifications first.",
  })
  @ApiZodQuery(adminCreatorListQuerySchema)
  list(@Query(new ZodValidationPipe(adminCreatorListQuerySchema)) query: AdminCreatorListQuery) {
    return this.admin.list(query);
  }

  @Get(":id")
  @ApiOperation({ summary: "Creator detail incl. verification screenshots (signed URLs, 5 min)" })
  detail(@Param("id", idParam) id: string) {
    return this.admin.detail(id);
  }

  @Patch(":id/verification")
  @ApiOperation({
    summary: "Approve or reject the pending verification (reason required on reject)",
  })
  @ApiZodBody(adminVerificationActionSchema)
  review(
    @CurrentUser("id") adminId: string,
    @Param("id", idParam) id: string,
    @Body(new ZodValidationPipe(adminVerificationActionSchema)) body: AdminVerificationActionInput,
    @Meta() meta: RequestMeta,
  ) {
    return this.admin.review(adminId, id, body.action, body.reason, meta);
  }

  @Patch(":id/status")
  @ApiOperation({ summary: "Suspend or re-activate a creator (reason required)" })
  @ApiZodBody(adminCreatorStatusSchema)
  status(
    @CurrentUser("id") adminId: string,
    @Param("id", idParam) id: string,
    @Body(new ZodValidationPipe(adminCreatorStatusSchema)) body: AdminCreatorStatusInput,
    @Meta() meta: RequestMeta,
  ) {
    return this.admin.setStatus(adminId, id, body.status, body.reason, meta);
  }
}
