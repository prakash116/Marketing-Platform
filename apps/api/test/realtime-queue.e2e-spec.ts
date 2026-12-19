import { type NestExpressApplication } from "@nestjs/platform-express";
import { QueueEvents } from "bullmq";
import { type AddressInfo } from "node:net";
import { io, type Socket } from "socket.io-client";
import { HealthQueueService } from "../src/infra/queue/health-queue.service";
import { QUEUE_PREFIX, QUEUES } from "../src/infra/queue/queue.constants";
import { buildRedisOptions } from "../src/infra/redis/redis.connection";
import { login, testPhone } from "./utils/auth";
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

  it("rejects a connection with no access token", async () => {
    const socket: Socket = io(`${baseUrl}/realtime`, { transports: ["websocket"], forceNew: true });
    try {
      const disconnectReason = await new Promise<string>((resolve, reject) => {
        const timeout = setTimeout(() => reject(new Error("socket was not disconnected")), 5_000);
        socket.on("disconnect", (reason: string) => {
          clearTimeout(timeout);
          resolve(reason);
        });
      });
      expect(disconnectReason).toBeTruthy();
    } finally {
      socket.disconnect();
    }
  });

  it("rejects a connection with a garbage token", async () => {
    const socket: Socket = io(`${baseUrl}/realtime`, {
      transports: ["websocket"],
      forceNew: true,
      auth: { token: "not-a-real-jwt" },
    });
    try {
      const disconnectReason = await new Promise<string>((resolve, reject) => {
        const timeout = setTimeout(() => reject(new Error("socket was not disconnected")), 5_000);
        socket.on("disconnect", (reason: string) => {
          clearTimeout(timeout);
          resolve(reason);
        });
      });
      expect(disconnectReason).toBeTruthy();
    } finally {
      socket.disconnect();
    }
  });

  it("accepts a connection with a valid access token and answers ping", async () => {
    const { accessToken } = await login(app, await testPhone(app));
    const socket: Socket = io(`${baseUrl}/realtime`, {
      transports: ["websocket"],
      forceNew: true,
      auth: { token: accessToken },
    });
    // Every event the client sees goes into the failure message, so a missing pong says
    // whether the socket never connected, was disconnected, or connected and stayed silent.
    const seen: string[] = [];
    socket.onAny((event: string) => seen.push(event));
    socket.on("disconnect", (reason: string) => seen.push(`disconnect:${reason}`));
    socket.on("exception", (err: unknown) => seen.push(`exception:${JSON.stringify(err)}`));
    try {
      const pong = await new Promise<{ at: string }>((resolve, reject) => {
        const timeout = setTimeout(
          () =>
            reject(
              new Error(
                `no pong within 10s; connected=${socket.connected} seen=[${seen.join(", ")}]`,
              ),
            ),
          10_000,
        );
        socket.on("connect_error", (err: Error) => {
          clearTimeout(timeout);
          reject(new Error(`connect_error: ${err.message}`));
        });
        socket.on("connect", () => {
          seen.push("connect");
          socket.emit("ping");
        });
        socket.on("pong", (data: { at: string }) => {
          clearTimeout(timeout);
          resolve(data);
        });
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
