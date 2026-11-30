import {
  type CursorQuery,
  type RecordPayoutInput,
  type RejectPaymentInput,
  UserRole,
  cursorQuerySchema,
  recordPayoutSchema,
  rejectPaymentSchema,
} from "@aurevia/shared";
import { Body, Controller, Get, HttpCode, HttpStatus, Param, Post, Query } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { CurrentUser, Roles } from "../../common/decorators";
import { ZodValidationPipe } from "../../common/pipes/zod-validation.pipe";
import { ApiZodBody, ApiZodQuery } from "../../common/swagger/zod-openapi";
import { idParam } from "../media/media.controller";
import { AdminPaymentsService } from "./admin-payments.service";

@ApiTags("Admin Payments")
@ApiBearerAuth()
@Roles(UserRole.ADMIN)
@Controller("admin")
export class AdminPaymentsController {
  constructor(private readonly admin: AdminPaymentsService) {}

  @Get("payments")
  @ApiZodQuery(cursorQuerySchema)
  @ApiOperation({ summary: "Payments submitted by businesses, awaiting verification" })
  pending(@Query(new ZodValidationPipe(cursorQuerySchema)) query: CursorQuery) {
    return this.admin.pendingPayments(query);
  }

  @Post("payments/:id/verify")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Verify a payment: contract becomes ACTIVE, invoice is generated" })
  async verify(@CurrentUser("id") adminId: string, @Param("id", idParam) id: string) {
    await this.admin.verifyPayment(adminId, id);
    return { success: true };
  }

  @Post("payments/:id/reject")
  @HttpCode(HttpStatus.OK)
  @ApiZodBody(rejectPaymentSchema)
  @ApiOperation({ summary: "Reject a payment (reason required); the business must resubmit" })
  async reject(
    @CurrentUser("id") adminId: string,
    @Param("id", idParam) id: string,
    @Body(new ZodValidationPipe(rejectPaymentSchema)) body: RejectPaymentInput,
  ) {
    await this.admin.rejectPayment(adminId, id, body);
    return { success: true };
  }

  @Get("payouts-due")
  @ApiZodQuery(cursorQuerySchema)
  @ApiOperation({ summary: "Approved contracts awaiting payout, with the computed breakdown" })
  payoutsDue(@Query(new ZodValidationPipe(cursorQuerySchema)) query: CursorQuery) {
    return this.admin.payoutsDue(query);
  }

  @Post("contracts/:id/payout")
  @ApiZodBody(recordPayoutSchema)
  @ApiOperation({ summary: "Mark the payout paid with a UTR; notifies the creator" })
  markPaid(
    @CurrentUser("id") adminId: string,
    @Param("id", idParam) id: string,
    @Body(new ZodValidationPipe(recordPayoutSchema)) body: RecordPayoutInput,
  ) {
    return this.admin.markPaid(adminId, id, body);
  }
}
