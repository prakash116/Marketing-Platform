import { type RedisService } from "../../infra/redis/redis.service";
import { NotificationType } from "@aurevia/shared";
import { type Queue } from "bullmq";
import { type RealtimeGateway } from "../../infra/realtime/realtime.gateway";
import { type PrismaService } from "../../infra/prisma/prisma.service";
import { type NotificationEmailJobData } from "./notifications.processor";
import { NotificationsService } from "./notifications.service";

interface NotificationRow {
  id: string;
  userId: string;
  type: string;
  title: string;
  body: string;
  link: string | null;
  readAt: Date | null;
  createdAt: Date;
}

function fakePrisma(options: { email?: string | null; emailOff?: string[] } = {}) {
  const rows: NotificationRow[] = [];
  let seq = 0;
  const prefs = new Map<string, string[]>();
  if (options.emailOff) prefs.set("u1", options.emailOff);
  return {
    rows,
    prefs,
    notification: {
      create: async ({ data }: { data: Omit<NotificationRow, "id" | "readAt" | "createdAt"> }) => {
        const row: NotificationRow = {
          ...data,
          id: `n${++seq}`,
          readAt: null,
          createdAt: new Date(),
        };
        rows.push(row);
        return row;
      },
      findMany: async () => [...rows].reverse(),
      updateMany: async ({ where }: { where: { id?: string; userId: string; readAt?: null } }) => {
        const hit = rows.filter(
          (r) => r.userId === where.userId && (!where.id || r.id === where.id) && !r.readAt,
        );
        hit.forEach((r) => (r.readAt = new Date()));
        return { count: hit.length };
      },
      count: async ({ where }: { where: { userId: string; readAt: null } }) =>
        rows.filter((r) => r.userId === where.userId && !r.readAt).length,
    },
    user: {
      findUnique: async () => ({
        email: options.email === undefined ? "u@example.com" : options.email,
      }),
    },
    notificationPreference: {
      findUnique: async ({ where }: { where: { userId: string } }) => {
        const emailOff = prefs.get(where.userId);
        return emailOff ? { emailOff } : null;
      },
      upsert: async ({
        where,
        create,
      }: {
        where: { userId: string };
        create: { emailOff: string[] };
      }) => {
        prefs.set(where.userId, create.emailOff);
        return { emailOff: create.emailOff };
      },
    },
  };
}

function fakeRealtime() {
  const emitted: { room: string; event: string; payload: unknown }[] = [];
  const server = {
    to: (room: string) => ({
      emit: (event: string, payload: unknown) => {
        emitted.push({ room, event, payload });
      },
    }),
  };
  return { emitted, server };
}

function fakeQueue() {
  const added: { name: string; data: NotificationEmailJobData }[] = [];
  return {
    added,
    add: async (name: string, data: NotificationEmailJobData) => {
      added.push({ name, data });
    },
  };
}

/** In-memory stand-in for the one Redis call notify makes (SET NX for emailOncePer). */
function fakeRedis(): RedisService {
  const keys = new Set<string>();
  return {
    client: {
      set: (key: string) => {
        if (keys.has(key)) return Promise.resolve(null);
        keys.add(key);
        return Promise.resolve("OK");
      },
    },
  } as unknown as RedisService;
}

function build(prismaOptions: Parameters<typeof fakePrisma>[0] = {}) {
  const prisma = fakePrisma(prismaOptions);
  const realtime = fakeRealtime();
  const queue = fakeQueue();
  const service = new NotificationsService(
    prisma as unknown as PrismaService,
    { server: realtime.server } as unknown as RealtimeGateway,
    fakeRedis(),
    queue as unknown as Queue<NotificationEmailJobData>,
  );
  return { service, prisma, realtime, queue };
}

describe("NotificationsService.notify", () => {
  it("writes the in-app row, pushes notification:new and unread:update", async () => {
    const { service, realtime } = build();
    await service.notify({
      userId: "u1",
      type: NotificationType.HIRED,
      title: "You've been hired!",
      body: "Summer Collection Reel",
      link: "/creator/work/c1",
    });

    expect(realtime.emitted).toHaveLength(2);
    expect(realtime.emitted[0]).toMatchObject({ room: "user:u1", event: "notification:new" });
    expect(realtime.emitted[1]).toMatchObject({
      room: "user:u1",
      event: "unread:update",
      payload: { notifications: 1 },
    });
  });

  it("queues an email for an emailable type when the user has an email and no opt-out", async () => {
    const { service, queue } = build({ email: "u@example.com" });
    await service.notify({ userId: "u1", type: NotificationType.HIRED, title: "t", body: "b" });
    expect(queue.added).toHaveLength(1);
    expect(queue.added[0]).toMatchObject({ name: "send-email", data: { to: "u@example.com" } });
  });

  it("emailOncePer sends one email per key but still writes every in-app row", async () => {
    const { service, queue, prisma } = build({ email: "u@example.com" });
    const input = {
      userId: "u1",
      type: NotificationType.JOB_MATCH,
      title: "t",
      body: "b",
      emailOncePer: { key: "job-match:c1:2026-12-10", ttlSeconds: 86_400 },
    };
    await service.notify(input);
    await service.notify(input);
    expect(queue.added).toHaveLength(1);
    expect(prisma.rows).toHaveLength(2);
  });

  it("never queues an email for NEW_MESSAGE, even with an email on file", async () => {
    const { service, queue } = build({ email: "u@example.com" });
    await service.notify({
      userId: "u1",
      type: NotificationType.NEW_MESSAGE,
      title: "t",
      body: "b",
    });
    expect(queue.added).toHaveLength(0);
  });

  it("skips the email when the user has no email on file (phone-only account)", async () => {
    const { service, queue } = build({ email: null });
    await service.notify({ userId: "u1", type: NotificationType.HIRED, title: "t", body: "b" });
    expect(queue.added).toHaveLength(0);
  });

  it("respects an opt-out for that specific notification type", async () => {
    const { service, queue } = build({
      email: "u@example.com",
      emailOff: [NotificationType.HIRED],
    });
    await service.notify({ userId: "u1", type: NotificationType.HIRED, title: "t", body: "b" });
    expect(queue.added).toHaveLength(0);
  });

  it("still emails a type the user has NOT opted out of", async () => {
    const { service, queue } = build({
      email: "u@example.com",
      emailOff: [NotificationType.HIRED],
    });
    await service.notify({
      userId: "u1",
      type: NotificationType.WORK_APPROVED,
      title: "t",
      body: "b",
    });
    expect(queue.added).toHaveLength(1);
  });

  it("never throws even if the realtime push fails", async () => {
    const { prisma } = build();
    const brokenRealtime = {
      server: {
        to: () => {
          throw new Error("socket down");
        },
      },
    } as unknown as RealtimeGateway;
    const queue = fakeQueue();
    const service = new NotificationsService(
      prisma as unknown as PrismaService,
      brokenRealtime,
      fakeRedis(),
      queue as unknown as Queue<NotificationEmailJobData>,
    );
    await expect(
      service.notify({ userId: "u1", type: NotificationType.HIRED, title: "t", body: "b" }),
    ).resolves.toBeUndefined();
  });
});

describe("NotificationsService read/write operations", () => {
  it("markRead flips readAt and recomputes the unread count", async () => {
    const { service, prisma, realtime } = build();
    await service.notify({ userId: "u1", type: NotificationType.HIRED, title: "a", body: "b" });
    await service.notify({ userId: "u1", type: NotificationType.HIRED, title: "c", body: "d" });
    realtime.emitted.length = 0;

    const [first, second] = prisma.rows;
    await service.markRead("u1", first!.id);
    expect(first!.readAt).not.toBeNull();
    expect(second!.readAt).toBeNull();
    expect(realtime.emitted.at(-1)).toMatchObject({
      event: "unread:update",
      payload: { notifications: 1 },
    });
  });

  it("markAllRead clears every unread row for that user", async () => {
    const { service, prisma } = build();
    await service.notify({ userId: "u1", type: NotificationType.HIRED, title: "a", body: "b" });
    await service.notify({ userId: "u1", type: NotificationType.HIRED, title: "c", body: "d" });

    await service.markAllRead("u1");
    expect(prisma.rows.every((r) => r.readAt !== null)).toBe(true);
  });

  it("setPreferences then getPreferences round-trips the opted-out types", async () => {
    const { service } = build();
    await service.setPreferences("u1", { emailOff: [NotificationType.HIRED] });
    const result = await service.getPreferences("u1");
    expect(result.emailOff).toEqual([NotificationType.HIRED]);
  });
});
