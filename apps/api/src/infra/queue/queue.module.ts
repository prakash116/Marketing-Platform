import { BullModule } from "@nestjs/bullmq";
import { Global, Module } from "@nestjs/common";
import { ConfigService } from "../../config/config.service";
import { buildRedisOptions } from "../redis/redis.connection";
import { HealthQueueService } from "./health-queue.service";
import { HealthProcessor } from "./health.processor";
import { DEFAULT_JOB_OPTIONS, QUEUE_PREFIX, QUEUES } from "./queue.constants";

/**
 * BullMQ root config (shared Redis connection settings + default job options) and the sample
 * `health` queue. Queues close automatically on shutdown via @nestjs/bullmq.
 */
@Global()
@Module({
  imports: [
    BullModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        // BullMQ workers need maxRetriesPerRequest: null for their blocking connections.
        connection: buildRedisOptions(config.get("REDIS_URL"), { maxRetriesPerRequest: null }),
        prefix: QUEUE_PREFIX,
        defaultJobOptions: DEFAULT_JOB_OPTIONS,
      }),
    }),
    BullModule.registerQueue({ name: QUEUES.HEALTH }),
  ],
  providers: [HealthProcessor, HealthQueueService],
  exports: [BullModule, HealthQueueService],
})
export class QueueModule {}
