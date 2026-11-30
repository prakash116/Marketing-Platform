import {
  type ChatParticipant,
  type ConversationListItem,
  type ConversationListQuery,
  type CursorMeta,
  ErrorCode,
  type MessageListQuery,
  type MessageView,
  NotificationType,
  type SendMessageInput,
  maskContactDetails,
} from "@aurevia/shared";
import { HttpStatus, Injectable } from "@nestjs/common";
import { type Message, type Prisma } from "@prisma/client";
import { AppException } from "../../common/exceptions/app.exception";
import { type Paginated, paginateCursor, toPrismaCursor } from "../../common/utils/pagination";
import { PrismaService } from "../../infra/prisma/prisma.service";
import { AuditService } from "../audit/audit.service";
import { MediaService } from "../media/media.service";
import { NotificationsService } from "../notifications/notifications.service";
import { RealtimeGateway } from "../../infra/realtime/realtime.gateway";

const include = {
  creator: { select: { id: true, userId: true, displayName: true, username: true, avatar: true } },
  business: { select: { id: true, userId: true, businessName: true, logo: true } },
} satisfies Prisma.ConversationInclude;

type ConversationWithRelations = Prisma.ConversationGetPayload<{ include: typeof include }>;

@Injectable()
export class ChatService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly media: MediaService,
    private readonly realtime: RealtimeGateway,
    private readonly notifications: NotificationsService,
    private readonly audit: AuditService,
  ) {}

  /** The one membership check every chat operation starts with: is this user a side of this
   *  conversation at all? Throws 404 rather than 403 (see common/utils/ownership.ts's reasoning
   *  — same principle, just not expressible through that helper because membership here is
   *  "creator.userId = me OR business.userId = me", not a single owner column). */
  async loadForUser(conversationId: string, userId: string): Promise<ConversationWithRelations> {
    const conversation = await this.prisma.conversation.findFirst({
      where: { id: conversationId, OR: [{ creator: { userId } }, { business: { userId } }] },
      include,
    });
    if (!conversation) {
      throw new AppException(
        HttpStatus.NOT_FOUND,
        ErrorCode.CONVERSATION_NOT_FOUND,
        "Conversation not found",
      );
    }
    return conversation;
  }

  async list(
    userId: string,
    query: ConversationListQuery,
  ): Promise<Paginated<ConversationListItem, CursorMeta>> {
    const rows = await this.prisma.conversation.findMany({
      where: { OR: [{ creator: { userId } }, { business: { userId } }] },
      include,
      orderBy: [{ lastMessageAt: "desc" }, { createdAt: "desc" }],
      ...toPrismaCursor(query),
    });

    const items = await Promise.all(rows.map((c) => this.toListItem(c, userId)));
    return paginateCursor(items, query);
  }

  async getMessages(
    userId: string,
    conversationId: string,
    query: MessageListQuery,
  ): Promise<Paginated<MessageView, CursorMeta>> {
    await this.loadForUser(conversationId, userId);
    const rows = await this.prisma.message.findMany({
      where: { conversationId },
      orderBy: { createdAt: "desc" },
      ...toPrismaCursor(query),
    });
    return paginateCursor(
      rows.map((m) => this.toMessageView(m)),
      query,
    );
  }

  async sendMessage(
    userId: string,
    conversationId: string,
    input: SendMessageInput,
  ): Promise<MessageView> {
    const conversation = await this.loadForUser(conversationId, userId);
    if (input.mediaIds.length) await this.media.assertUsable(userId, input.mediaIds, "SAMPLE");

    const { masked, detected } = maskContactDetails(input.body);
    if (detected.length) {
      await this.audit.log({
        actorId: userId,
        action: "chat.contact_detail_masked",
        entity: "Conversation",
        entityId: conversationId,
        data: { detected },
      });
    }

    const [message] = await this.prisma.$transaction([
      this.prisma.message.create({
        data: { conversationId, senderId: userId, body: masked, mediaIds: input.mediaIds },
      }),
      this.prisma.conversation.update({
        where: { id: conversationId },
        data: { lastMessageAt: new Date() },
      }),
    ]);

    const view = this.toMessageView(message);
    const recipientUserId =
      conversation.creator.userId === userId
        ? conversation.business.userId
        : conversation.creator.userId;

    this.realtime.server.to(`conversation:${conversationId}`).emit("message:new", view);
    this.realtime.server.to(`user:${recipientUserId}`).emit("message:new", view);

    await this.notifications.notify({
      userId: recipientUserId,
      type: NotificationType.NEW_MESSAGE,
      title: this.senderName(conversation, userId),
      body: masked.length > 140 ? `${masked.slice(0, 140)}…` : masked,
      link: `/creator/messages/${conversationId}`,
    });

    return view;
  }

  async markRead(userId: string, conversationId: string): Promise<void> {
    await this.loadForUser(conversationId, userId);
    await this.prisma.message.updateMany({
      where: { conversationId, senderId: { not: userId }, readAt: null },
      data: { readAt: new Date() },
    });
    this.realtime.server.to(`conversation:${conversationId}`).emit("message:read", {
      conversationId,
      readBy: userId,
    });
  }

  async unreadTotal(userId: string): Promise<number> {
    return this.prisma.message.count({
      where: {
        senderId: { not: userId },
        readAt: null,
        conversation: { OR: [{ creator: { userId } }, { business: { userId } }] },
      },
    });
  }

  private senderName(conversation: ConversationWithRelations, senderUserId: string): string {
    const isCreatorSender = conversation.creator.userId === senderUserId;
    return isCreatorSender
      ? conversation.creator.displayName || conversation.creator.username || "A creator"
      : conversation.business.businessName || "A business";
  }

  private async toListItem(
    c: ConversationWithRelations,
    userId: string,
  ): Promise<ConversationListItem> {
    const isCreatorSide = c.creator.userId === userId;
    const counterpart: ChatParticipant = isCreatorSide
      ? {
          userId: c.business.userId,
          name: c.business.businessName || "Business",
          avatarUrl: this.media.publicUrl(c.business.logo),
        }
      : {
          userId: c.creator.userId,
          name: c.creator.displayName || c.creator.username || "Creator",
          avatarUrl: this.media.publicUrl(c.creator.avatar),
        };

    const [lastMessage, unreadCount, job] = await Promise.all([
      this.prisma.message.findFirst({
        where: { conversationId: c.id },
        orderBy: { createdAt: "desc" },
      }),
      this.prisma.message.count({
        where: { conversationId: c.id, senderId: { not: userId }, readAt: null },
      }),
      c.jobId
        ? this.prisma.job.findUnique({ where: { id: c.jobId }, select: { title: true } })
        : null,
    ]);

    return {
      id: c.id,
      jobTitle: job?.title ?? null,
      counterpart,
      lastMessagePreview: lastMessage?.body ?? null,
      lastMessageAt: c.lastMessageAt?.toISOString() ?? null,
      unreadCount,
    };
  }

  private toMessageView(m: Message): MessageView {
    return {
      id: m.id,
      conversationId: m.conversationId,
      senderId: m.senderId,
      body: m.body,
      mediaIds: m.mediaIds,
      createdAt: m.createdAt.toISOString(),
      readAt: m.readAt?.toISOString() ?? null,
    };
  }
}
