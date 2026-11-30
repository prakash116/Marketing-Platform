import { Module } from "@nestjs/common";
import { BusinessModule } from "../business/business.module";
import { CreatorsModule } from "../creators/creators.module";
import { MediaModule } from "../media/media.module";
import { NotificationsModule } from "../notifications/notifications.module";
import { BusinessJobsController } from "./business-jobs.controller";
import { BusinessJobsService } from "./business-jobs.service";
import { JobsController } from "./jobs.controller";
import { JobsService } from "./jobs.service";

@Module({
  imports: [MediaModule, CreatorsModule, BusinessModule, NotificationsModule],
  controllers: [JobsController, BusinessJobsController],
  providers: [JobsService, BusinessJobsService],
  exports: [JobsService, BusinessJobsService],
})
export class JobsModule {}
