import { type NestExpressApplication } from "@nestjs/platform-express";
import { QueueEvents } from "bullmq";
import { type AddressInfo } from "node:net";
import { io, type Socket } from "socket.io-client";
import { HealthQueueService } from "../src/infra/queue/health-queue.service";
import { QUEUE_PREFIX, QUEUES } from "../src/infra/queue/queue.constants";
import { buildRedisOptions } from "../src/infra/redis/redis.connection";
import { createTestApp } from "./utils/create-test-app";

describe("Realtime & queue plumbing (e2e)", () => {
  let app: NestExpressApplication;
  let baseUrl: string;

  beforeAll(async () => {
    app = await createTestApp();
    await app.listen(0, "127.0.0.1");
    const { port } = app.getHttpServer().address() as AddressInfo;
    baseUrl = `http://127.0.0.1:${port}`;
  });

  afterAll(async () => {
    await app.close();
  });

  it("accepts Socket.IO connections on /realtime and answers ping", async () => {
    const socket: Socket = io(`${baseUrl}/realtime`, { transports: ["websocket"], forceNew: true });
    try {
      const pong = await new Promise<{ at: string }>((resolve, reject) => {
        socket.on("connect_error", reject);
        socket.on("connect", () => socket.emit("ping"));
        socket.on("pong", resolve);
      });
      expect(new Date(pong.at).toString()).not.toBe("Invalid Date");
    } finally {
      socket.disconnect();
    }
  });

  it("processes a job on the health queue", async () => {
    const events = new QueueEvents(QUEUES.HEALTH, {
      connection: buildRedisOptions(process.env.REDIS_URL!, { maxRetriesPerRequest: null }),
      prefix: QUEUE_PREFIX,
    });
    try {
      await events.waitUntilReady();
      const job = await app.get(HealthQueueService).enqueuePing("e2e");
      const result = await job.waitUntilFinished(events, 10_000);
      expect(result.pong).toBe("e2e");
    } finally {
      await events.close();
    }
  });
});
