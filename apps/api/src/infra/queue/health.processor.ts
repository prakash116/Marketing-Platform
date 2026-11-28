import { Processor, WorkerHost } from "@nestjs/bullmq";
import { Logger } from "@nestjs/common";
import { type Job } from "bullmq";
import { QUEUES } from "./queue.constants";

export interface HealthJobData {
  ping: string;
}

export interface HealthJobResult {
  pong: string;
  processedAt: string;
}

/** Sample worker: proves the queue pipeline works end to end. Copy this shape for real queues. */
@Processor(QUEUES.HEALTH)
export class HealthProcessor extends WorkerHost {
  private readonly logger = new Logger(HealthProcessor.name);

  async process(job: Job<HealthJobData>): Promise<HealthJobResult> {
    this.logger.debug(`Processing ${job.name}#${job.id}`);
    return { pong: job.data.ping, processedAt: new Date().toISOString() };
  }
}
