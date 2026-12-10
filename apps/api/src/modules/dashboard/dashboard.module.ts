import { Module } from "@nestjs/common";
import { BusinessModule } from "../business/business.module";
import { ChatModule } from "../chat/chat.module";
import { CreatorsModule } from "../creators/creators.module";
import { JobsModule } from "../jobs/jobs.module";
import { NotificationsModule } from "../notifications/notifications.module";
import { PaymentsModule } from "../payments/payments.module";
import { ProfileViewsModule } from "../profile-views/profile-views.module";
import { BusinessDashboardController } from "./business-dashboard.controller";
import { BusinessDashboardService } from "./business-dashboard.service";
import { DashboardController } from "./dashboard.controller";
import { DashboardService } from "./dashboard.service";

@Module({
  imports: [
    CreatorsModule,
    BusinessModule,
    JobsModule,
    ChatModule,
    NotificationsModule,
    PaymentsModule,
    ProfileViewsModule,
  ],
  controllers: [DashboardController, BusinessDashboardController],
  providers: [DashboardService, BusinessDashboardService],
  exports: [BusinessDashboardService],
})
export class DashboardModule {}
