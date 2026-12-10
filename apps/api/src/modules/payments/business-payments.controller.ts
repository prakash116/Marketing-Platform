import {
  type SpendReportQuery,
  spendReportQuerySchema,
  type BusinessPaymentListQuery,
  businessPaymentListQuerySchema,
  type InvoiceListQuery,
  invoiceListQuerySchema,
  type SubmitPaymentInput,
  UserRole,
  submitPaymentSchema,
} from "@aurevia/shared";
import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Query,
  Res,
} from "@nestjs/common";
import { type Response } from "express";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { CurrentUser, Roles } from "../../common/decorators";
import { ZodValidationPipe } from "../../common/pipes/zod-validation.pipe";
import { ApiZodBody, ApiZodQuery } from "../../common/swagger/zod-openapi";
import { idParam } from "../media/media.controller";
import { BusinessInvoicesService } from "./business-invoices.service";
import { SpendReportService } from "./spend-report.service";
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

/** T9: brief-path aliases + payment/invoice lists for the business dashboard. */
@ApiTags("Business Payments")
@ApiBearerAuth()
@Roles(UserRole.BUSINESS)
@Controller()
export class BusinessBillingController {
  constructor(
    private readonly payments: BusinessPaymentsService,
    private readonly invoices: BusinessInvoicesService,
    private readonly spend: SpendReportService,
  ) {}

  @Get("contracts/:id/payment-summary")
  @ApiOperation({
    summary: "Payment summary for a contract (alias of business/contracts/:id/payment)",
  })
  summary(@CurrentUser("id") userId: string, @Param("id", idParam) id: string) {
    return this.payments.paymentPage(userId, id);
  }

  @Post("contracts/:id/payments")
  @HttpCode(HttpStatus.OK)
  @ApiZodBody(submitPaymentSchema)
  @ApiOperation({ summary: "Submit UTR + screenshot for a contract's payment (alias)" })
  async submit(
    @CurrentUser("id") userId: string,
    @Param("id", idParam) id: string,
    @Body(new ZodValidationPipe(submitPaymentSchema)) body: SubmitPaymentInput,
  ) {
    await this.payments.submitPayment(userId, id, body);
    return { success: true };
  }

  @Get("businesses/me/payments")
  @ApiZodQuery(businessPaymentListQuerySchema)
  @ApiOperation({ summary: "This business's payments with status and resubmit flag" })
  listPayments(
    @CurrentUser("id") userId: string,
    @Query(new ZodValidationPipe(businessPaymentListQuerySchema)) query: BusinessPaymentListQuery,
  ) {
    return this.payments.listPayments(userId, query);
  }

  @Get("businesses/me/invoices")
  @ApiZodQuery(invoiceListQuerySchema)
  @ApiOperation({ summary: "This business's GST invoices" })
  listInvoices(
    @CurrentUser("id") userId: string,
    @Query(new ZodValidationPipe(invoiceListQuerySchema)) query: InvoiceListQuery,
  ) {
    return this.invoices.list(userId, query);
  }

  @Get("businesses/me/reports/spend")
  @ApiZodQuery(spendReportQuerySchema)
  @ApiOperation({ summary: "Spend report grouped by month, creator or job" })
  spendReport(
    @CurrentUser("id") userId: string,
    @Query(new ZodValidationPipe(spendReportQuerySchema)) query: SpendReportQuery,
  ) {
    return this.spend.report(userId, query);
  }

  @Get("businesses/me/reports/spend.csv")
  @ApiZodQuery(spendReportQuerySchema)
  @ApiOperation({ summary: "Spend report as a CSV download" })
  async spendReportCsv(
    @CurrentUser("id") userId: string,
    @Query(new ZodValidationPipe(spendReportQuerySchema)) query: SpendReportQuery,
    @Res() res: Response,
  ) {
    const csv = await this.spend.csv(userId, query);
    res
      .type("text/csv; charset=utf-8")
      .setHeader("Content-Disposition", 'attachment; filename="spend-report.csv"')
      .send(csv);
  }

  @Get("invoices/:id/pdf")
  @ApiOperation({ summary: "Short-lived signed URL for the invoice PDF (rendered on demand)" })
  pdf(@CurrentUser("id") userId: string, @Param("id", idParam) id: string) {
    return this.invoices.pdfUrl(userId, id);
  }
}
