import { Module } from "@nestjs/common";
import { BusinessModule } from "../business/business.module";
import { CreatorsModule } from "../creators/creators.module";
import { JobsModule } from "../jobs/jobs.module";
import { MediaModule } from "../media/media.module";
import { NotificationsModule } from "../notifications/notifications.module";
import { AdminPaymentsController } from "./admin-payments.controller";
import { AdminPaymentsService } from "./admin-payments.service";
import { BusinessInvoicesService } from "./business-invoices.service";
import {
  BusinessBillingController,
  BusinessPaymentsController,
} from "./business-payments.controller";
import { BusinessPaymentsService } from "./business-payments.service";
import { SpendReportService } from "./spend-report.service";
import { EarningsController } from "./earnings.controller";
import { EarningsService } from "./earnings.service";

@Module({
  imports: [MediaModule, BusinessModule, CreatorsModule, JobsModule, NotificationsModule],
  controllers: [
    BusinessPaymentsController,
    BusinessBillingController,
    EarningsController,
    AdminPaymentsController,
  ],
  providers: [
    SpendReportService,
    BusinessPaymentsService,
    BusinessInvoicesService,
    EarningsService,
    AdminPaymentsService,
  ],
  exports: [EarningsService],
})
export class PaymentsModule {}
