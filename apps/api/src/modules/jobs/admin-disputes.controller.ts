import {
  type CursorQuery,
  cursorQuerySchema,
  type ResolveDisputeInput,
  resolveDisputeSchema,
  UserRole,
} from "@aurevia/shared";
import { Body, Controller, Get, HttpCode, HttpStatus, Param, Post, Query } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { CurrentUser, Roles } from "../../common/decorators";
import { ZodValidationPipe } from "../../common/pipes/zod-validation.pipe";
import { ApiZodBody, ApiZodQuery } from "../../common/swagger/zod-openapi";
import { idParam } from "../media/media.controller";
import { AdminDisputesService } from "./admin-disputes.service";

@ApiTags("Admin Disputes")
@ApiBearerAuth()
@Roles(UserRole.ADMIN)
@Controller("admin")
export class AdminDisputesController {
  constructor(private readonly disputes: AdminDisputesService) {}

  @Get("disputes")
  @ApiZodQuery(cursorQuerySchema)
  @ApiOperation({ summary: "Open disputes, oldest first, with evidence and what was paid" })
  open(@Query(new ZodValidationPipe(cursorQuerySchema)) query: CursorQuery) {
    return this.disputes.open(query);
  }

  @Post("disputes/:id/resolve")
  @HttpCode(HttpStatus.OK)
  @ApiZodBody(resolveDisputeSchema)
  @ApiOperation({
    summary:
      "Resolve a dispute: RESUME (work continues), RELEASE (approve for payout) or REFUND (return the payment, UTR required)",
  })
  async resolve(
    @CurrentUser("id") adminId: string,
    @Param("id", idParam) id: string,
    @Body(new ZodValidationPipe(resolveDisputeSchema)) body: ResolveDisputeInput,
  ) {
    await this.disputes.resolve(adminId, id, body);
    return { success: true };
  }
}
