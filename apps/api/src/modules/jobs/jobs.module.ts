import { BullModule } from "@nestjs/bullmq";
import { Module } from "@nestjs/common";
import { QUEUES } from "../../infra/queue/queue.constants";
import { BusinessModule } from "../business/business.module";
import { CreatorsModule } from "../creators/creators.module";
import { MediaModule } from "../media/media.module";
import { NotificationsModule } from "../notifications/notifications.module";
import { AutoApproveScheduler, ScheduledJobsProcessor } from "./auto-approve.processor";
import { BusinessContractsController } from "./business-contracts.controller";
import { BusinessJobsController } from "./business-jobs.controller";
import { BusinessJobsService } from "./business-jobs.service";
import { JobsController } from "./jobs.controller";
import { JobsService } from "./jobs.service";

@Module({
  imports: [
    MediaModule,
    CreatorsModule,
    BusinessModule,
    NotificationsModule,
    BullModule.registerQueue({ name: QUEUES.SCHEDULED }),
  ],
  controllers: [JobsController, BusinessJobsController, BusinessContractsController],
  providers: [JobsService, BusinessJobsService, AutoApproveScheduler, ScheduledJobsProcessor],
  exports: [JobsService, BusinessJobsService],
})
export class JobsModule {}
