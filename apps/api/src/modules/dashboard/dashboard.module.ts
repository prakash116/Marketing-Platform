import { Module } from "@nestjs/common";
import { ChatModule } from "../chat/chat.module";
import { CreatorsModule } from "../creators/creators.module";
import { JobsModule } from "../jobs/jobs.module";
import { NotificationsModule } from "../notifications/notifications.module";
import { PaymentsModule } from "../payments/payments.module";
import { ProfileViewsModule } from "../profile-views/profile-views.module";
import { DashboardController } from "./dashboard.controller";
import { DashboardService } from "./dashboard.service";

@Module({
  imports: [
    CreatorsModule,
    JobsModule,
    ChatModule,
    NotificationsModule,
    PaymentsModule,
    ProfileViewsModule,
  ],
  controllers: [DashboardController],
  providers: [DashboardService],
})
export class DashboardModule {}
