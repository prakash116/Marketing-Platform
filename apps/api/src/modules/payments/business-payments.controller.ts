import { type SubmitPaymentInput, UserRole, submitPaymentSchema } from "@aurevia/shared";
import { Body, Controller, Get, HttpCode, HttpStatus, Param, Post } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { CurrentUser, Roles } from "../../common/decorators";
import { ZodValidationPipe } from "../../common/pipes/zod-validation.pipe";
import { ApiZodBody } from "../../common/swagger/zod-openapi";
import { idParam } from "../media/media.controller";
import { BusinessPaymentsService } from "./business-payments.service";

@ApiTags("Business Payments")
@ApiBearerAuth()
@Roles(UserRole.BUSINESS)
@Controller("business/contracts/:id/payment")
export class BusinessPaymentsController {
  constructor(private readonly payments: BusinessPaymentsService) {}

  @Get()
  @ApiOperation({ summary: "Amount owed + platform fee + GST + total, with a UPI pay link" })
  page(@CurrentUser("id") userId: string, @Param("id", idParam) id: string) {
    return this.payments.paymentPage(userId, id);
  }

  @Post()
  @HttpCode(HttpStatus.OK)
  @ApiZodBody(submitPaymentSchema)
  @ApiOperation({ summary: "Submit the UTR (and optional screenshot) for this contract's payment" })
  async submit(
    @CurrentUser("id") userId: string,
    @Param("id", idParam) id: string,
    @Body(new ZodValidationPipe(submitPaymentSchema)) body: SubmitPaymentInput,
  ) {
    await this.payments.submitPayment(userId, id, body);
    return { success: true };
  }
}
