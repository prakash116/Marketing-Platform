import { type AuditService } from "../audit/audit.service";
import { type MediaService } from "../media/media.service";
import { type NotificationsService } from "../notifications/notifications.service";
import { type PrismaService } from "../../infra/prisma/prisma.service";
import { type RealtimeGateway } from "../../infra/realtime/realtime.gateway";
import { ChatService } from "./chat.service";

interface MessageRow {
  id: string;
  conversationId: string;
  senderId: string;
  body: string;
  mediaIds: string[];
  readAt: Date | null;
  createdAt: Date;
}

const CREATOR_USER = "creator-user-1";
const BUSINESS_USER = "business-user-1";
const CONVERSATION = {
  id: "conv1",
  creator: {
    id: "cp1",
    userId: CREATOR_USER,
    displayName: "Rahul",
    username: "rahul",
    avatar: null,
  },
  business: { id: "bp1", userId: BUSINESS_USER, businessName: "Glow Salon", logo: null },
};

function fakePrisma() {
  const messages: MessageRow[] = [];
  let seq = 0;
  return {
    messages,
    conversation: {
      findFirst: async ({
        where,
      }: {
        where: {
          id: string;
          OR: ({ creator: { userId: string } } | { business: { userId: string } })[];
        };
      }) => {
        if (where.id !== CONVERSATION.id) return null;
        // Each OR clause embeds the caller's own userId, e.g. `{ creator: { userId: callerId } }`.
        // In Postgres that only matches a row when callerId equals the row's real
        // creator/business userId — simulate exactly that instead of ignoring who's asking.
        const isMember = where.OR.some(
          (clause) =>
            ("creator" in clause && clause.creator.userId === CONVERSATION.creator.userId) ||
            ("business" in clause && clause.business.userId === CONVERSATION.business.userId),
        );
        return isMember ? CONVERSATION : null;
      },
      update: async () => ({}),
    },
    message: {
      create: async ({ data }: { data: Omit<MessageRow, "id" | "readAt" | "createdAt"> }) => {
        const row: MessageRow = { ...data, id: `m${++seq}`, readAt: null, createdAt: new Date() };
        messages.push(row);
        return row;
      },
      findMany: async () => [...messages].reverse(),
      findFirst: async () => messages.at(-1) ?? null,
      count: async ({ where }: { where: { senderId: { not: string }; readAt: null } }) =>
        messages.filter((m) => m.senderId !== where.senderId.not && !m.readAt).length,
      updateMany: async ({ where }: { where: { senderId: { not: string }; readAt: null } }) => {
        const hit = messages.filter((m) => m.senderId !== where.senderId.not && !m.readAt);
        hit.forEach((m) => (m.readAt = new Date()));
        return { count: hit.length };
      },
    },
    $transaction: async <T>(ops: Promise<T>[]) => Promise.all(ops),
  };
}

function fakeRealtime() {
  const emitted: { room: string; event: string; payload: unknown }[] = [];
  return {
    emitted,
    server: {
      to: (room: string) => ({
        emit: (event: string, payload: unknown) => emitted.push({ room, event, payload }),
      }),
    },
  };
}

function build() {
  const prisma = fakePrisma();
  const realtime = fakeRealtime();
  const notified: unknown[] = [];
  const audited: unknown[] = [];
  const notifications = { notify: async (input: unknown) => notified.push(input) };
  const audit = { log: async (entry: unknown) => audited.push(entry) };
  const media = { assertUsable: async () => [], publicUrl: () => null };

  const service = new ChatService(
    prisma as unknown as PrismaService,
    media as unknown as MediaService,
    { server: realtime.server } as unknown as RealtimeGateway,
    notifications as unknown as NotificationsService,
    audit as unknown as AuditService,
  );
  return { service, prisma, realtime, notified, audited };
}

describe("ChatService.loadForUser", () => {
  it("resolves for either side of the conversation", async () => {
    const { service } = build();
    await expect(service.loadForUser(CONVERSATION.id, CREATOR_USER)).resolves.toBeDefined();
    await expect(service.loadForUser(CONVERSATION.id, BUSINESS_USER)).resolves.toBeDefined();
  });

  it("throws CONVERSATION_NOT_FOUND for someone who is not a side of it", async () => {
    const { service } = build();
    await expect(service.loadForUser(CONVERSATION.id, "some-other-user")).rejects.toMatchObject({
      status: 404,
    });
  });
});

describe("ChatService.sendMessage", () => {
  it("stores the message and pushes message:new to the conversation room and the recipient", async () => {
    const { service, realtime } = build();
    await service.sendMessage(CREATOR_USER, CONVERSATION.id, { body: "Hi there!", mediaIds: [] });

    expect(realtime.emitted).toEqual([
      expect.objectContaining({ room: `conversation:${CONVERSATION.id}`, event: "message:new" }),
      expect.objectContaining({ room: `user:${BUSINESS_USER}`, event: "message:new" }),
    ]);
  });

  it("notifies the OTHER side, never the sender", async () => {
    const { service, notified } = build();
    await service.sendMessage(CREATOR_USER, CONVERSATION.id, { body: "hello", mediaIds: [] });
    expect(notified).toHaveLength(1);
    expect(notified[0]).toMatchObject({ userId: BUSINESS_USER, type: "NEW_MESSAGE" });
  });

  it("masks a phone number before storing and logs the attempt", async () => {
    const { service, prisma, audited } = build();
    await service.sendMessage(CREATOR_USER, CONVERSATION.id, {
      body: "call me on 9876543210",
      mediaIds: [],
    });
    expect(prisma.messages[0]?.body).not.toContain("9876543210");
    expect(audited).toHaveLength(1);
    expect(audited[0]).toMatchObject({ action: "chat.contact_detail_masked" });
  });

  it("stores ordinary text unchanged and logs nothing", async () => {
    const { service, prisma, audited } = build();
    await service.sendMessage(CREATOR_USER, CONVERSATION.id, {
      body: "Can you do a 30 second reel?",
      mediaIds: [],
    });
    expect(prisma.messages[0]?.body).toBe("Can you do a 30 second reel?");
    expect(audited).toHaveLength(0);
  });

  it("rejects a sender who is not a member of the conversation", async () => {
    const { service } = build();
    await expect(
      service.sendMessage("stranger", CONVERSATION.id, { body: "hi", mediaIds: [] }),
    ).rejects.toMatchObject({ status: 404 });
  });
});

describe("ChatService.markRead", () => {
  it("marks only messages sent by the OTHER side as read", async () => {
    const { service, prisma } = build();
    await service.sendMessage(CREATOR_USER, CONVERSATION.id, {
      body: "from creator",
      mediaIds: [],
    });
    await service.sendMessage(BUSINESS_USER, CONVERSATION.id, {
      body: "from business",
      mediaIds: [],
    });

    await service.markRead(CREATOR_USER, CONVERSATION.id);

    const [fromCreator, fromBusiness] = prisma.messages;
    expect(fromCreator!.readAt).toBeNull(); // the reader's own message is not "read by self"
    expect(fromBusiness!.readAt).not.toBeNull();
  });
});
