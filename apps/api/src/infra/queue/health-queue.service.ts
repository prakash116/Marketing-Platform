import { InjectQueue } from "@nestjs/bullmq";
import { Injectable } from "@nestjs/common";
import { type Job, Queue } from "bullmq";
import { type HealthJobData, type HealthJobResult } from "./health.processor";
import { QUEUES } from "./queue.constants";

/** Sample producer for the `health` queue. */
@Injectable()
export class HealthQueueService {
  constructor(
    @InjectQueue(QUEUES.HEALTH) private readonly queue: Queue<HealthJobData, HealthJobResult>,
  ) {}

  enqueuePing(ping = "ping"): Promise<Job<HealthJobData, HealthJobResult>> {
    return this.queue.add("ping", { ping });
  }
}
