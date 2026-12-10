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
import { JobMatchingService } from "./job-matching.service";
import { JobStatsService } from "./job-stats.service";
import { SavedJobsController, SavedJobsService } from "./saved-jobs.controller";
import { PublicJobsController } from "./public-jobs.controller";
import { PublicJobsService } from "./public-jobs.service";

@Module({
  imports: [
    MediaModule,
    CreatorsModule,
    BusinessModule,
    NotificationsModule,
    BullModule.registerQueue({ name: QUEUES.SCHEDULED }),
  ],
  controllers: [
    JobsController,
    BusinessJobsController,
    BusinessContractsController,
    PublicJobsController,
    SavedJobsController,
  ],
  providers: [
    JobsService,
    BusinessJobsService,
    PublicJobsService,
    JobMatchingService,
    JobStatsService,
    SavedJobsService,
    AutoApproveScheduler,
    ScheduledJobsProcessor,
  ],
  exports: [JobsService, BusinessJobsService, PublicJobsService],
})
export class JobsModule {}
