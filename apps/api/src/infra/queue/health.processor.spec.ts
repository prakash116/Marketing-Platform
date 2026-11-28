import { type Job } from "bullmq";
import { type HealthJobData, HealthProcessor } from "./health.processor";
import { DEFAULT_JOB_OPTIONS } from "./queue.constants";

describe("HealthProcessor", () => {
  it("echoes the ping payload", async () => {
    const processor = new HealthProcessor();
    const job = { id: "1", name: "ping", data: { ping: "hello" } } as Job<HealthJobData>;
    const result = await processor.process(job);
    expect(result.pong).toBe("hello");
    expect(new Date(result.processedAt).toString()).not.toBe("Invalid Date");
  });

  it("uses 3 attempts, exponential backoff and 1 day completed retention", () => {
    expect(DEFAULT_JOB_OPTIONS).toMatchObject({
      attempts: 3,
      backoff: { type: "exponential" },
      removeOnComplete: { age: 86_400 },
    });
  });
});
