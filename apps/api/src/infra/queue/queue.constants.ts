import { type DefaultJobOptions } from "bullmq";

/** Every queue name lives here. Register a queue in its feature module with `BullModule.registerQueue`. */
export const QUEUES = {
  HEALTH: "health",
  NOTIFICATIONS: "notifications",
  MEDIA: "media",
  INVOICES: "invoices",
  SCHEDULED: "scheduled",
} as const;
export type QueueName = (typeof QUEUES)[keyof typeof QUEUES];

export const QUEUE_PREFIX = "aurevia";

export const DEFAULT_JOB_OPTIONS: DefaultJobOptions = {
  attempts: 3,
  backoff: { type: "exponential", delay: 1_000 },
  removeOnComplete: { age: 24 * 60 * 60 },
  removeOnFail: { age: 7 * 24 * 60 * 60 },
};
