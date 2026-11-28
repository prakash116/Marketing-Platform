import { Injectable, Logger } from "@nestjs/common";
import { Cron, CronExpression } from "@nestjs/schedule";

/**
 * Cron jobs run inside every API process. Once more than one API instance runs, move
 * heavy/at-most-once jobs to the BullMQ `scheduled` queue (repeatable jobs) instead.
 */
@Injectable()
export class SampleJobs {
  private readonly logger = new Logger(SampleJobs.name);

  @Cron(CronExpression.EVERY_HOUR, { name: "heartbeat", timeZone: "UTC" })
  heartbeat(): void {
    this.logger.log("Scheduler heartbeat");
  }

  // TODO(deliveries): auto-approve deliveries that are still pending 5 days after submission.
  // @Cron(CronExpression.EVERY_30_MINUTES, { name: "auto-approve-deliveries", timeZone: "UTC" })
  // async autoApproveDeliveries() {}
}
