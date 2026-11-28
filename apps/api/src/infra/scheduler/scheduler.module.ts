import { Module } from "@nestjs/common";
import { ScheduleModule } from "@nestjs/schedule";
import { SampleJobs } from "./sample.jobs";

@Module({
  imports: [ScheduleModule.forRoot()],
  providers: [SampleJobs],
})
export class SchedulerModule {}
