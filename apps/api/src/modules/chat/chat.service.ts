import {
  type ChatParticipant,
  type ChatPermissionView,
  type ConversationListItem,
  type ConversationListQuery,
  type CursorMeta,
  ErrorCode,
  type MessageListQuery,
  type MessageView,
  NotificationType,
  type SendMessageInput,
  type StartConversationInput,
  maskContactDetails,
} from "@aurevia/shared";
import { HttpStatus, Injectable } from "@nestjs/common";
import { type Message, Prisma } from "@prisma/client";
import { AppException } from "../../common/exceptions/app.exception";
import { type Paginated, paginateCursor, toPrismaCursor } from "../../common/utils/pagination";
import { PrismaService } from "../../infra/prisma/prisma.service";
import { businessIdForUser, relatedCreatorIds } from "../../common/utils/relations";
import { AuditService } from "../audit/audit.service";
import { MediaService } from "../media/media.service";
import { NotificationsService } from "../notifications/notifications.service";
import { RealtimeGateway } from "../../infra/realtime/realtime.gateway";

const include = {
  creator: { select: { id: true, userId: true, displayName: true, username: true, avatar: true } },
  business: { select: { id: true, userId: true, businessName: true, logo: true, slug: true } },
} satisfies Prisma.ConversationInclude;

type ConversationWithRelations = Prisma.ConversationGetPayload<{ include: typeof include }>;

const forbiddenStart = () =>
  new AppException(HttpStatus.FORBIDDEN, ErrorCode.FORBIDDEN, "No profile for this role");
const counterpartNotFound = () =>
  new AppException(HttpStatus.NOT_FOUND, ErrorCode.PROFILE_NOT_FOUND, "Profile not found");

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
      where: {
        OR: [{ creator: { userId } }, { business: { userId } }],
        ...(query.filter === "unread"
          ? { messages: { some: { senderId: { not: userId }, readAt: null } } }
          : {}),
      },
      include,
      orderBy: [{ lastMessageAt: "desc" }, { createdAt: "desc" }],
      ...toPrismaCursor(query),
    });

    const items = await Promise.all(rows.map((c) => this.toListItem(c, userId)));
    return paginateCursor(items, query);
  }

  /**
   * T13a: start (or reuse) the one conversation between a business and a creator. Allowed only
   * when a relation already exists: an application, an invite, an offer, a contract, or an
   * accepted connection. The optional context (job/offer/contract) is attached when the pair's
   * conversation is created, and ignored when one already exists.
   */
  async start(userId: string, input: StartConversationInput): Promise<ConversationListItem> {
    let creatorId: string;
    let businessId: string;
    if (input.creatorId) {
      const business = await this.prisma.businessProfile.findFirst({
        where: { userId, deletedAt: null },
        select: { id: true },
      });
      if (!business) throw forbiddenStart();
      const creator = await this.prisma.creatorProfile.findFirst({
        where: { id: input.creatorId, status: "ACTIVE", user: { deletedAt: null } },
        select: { id: true },
      });
      if (!creator) throw counterpartNotFound();
      creatorId = creator.id;
      businessId = business.id;
    } else {
      const creator = await this.prisma.creatorProfile.findUnique({
        where: { userId },
        select: { id: true },
      });
      if (!creator) throw forbiddenStart();
      const business = await this.prisma.businessProfile.findFirst({
        where: { id: input.businessId, deletedAt: null, user: { deletedAt: null } },
        select: { id: true },
      });
      if (!business) throw counterpartNotFound();
      creatorId = creator.id;
      businessId = business.id;
    }

    await this.assertRelated(creatorId, businessId);

    const existing = await this.prisma.conversation.findFirst({
      where: { creatorId, businessId },
      include,
      orderBy: [{ lastMessageAt: "desc" }, { createdAt: "desc" }],
    });
    if (existing) return this.toListItem(existing, userId);

    const context = await this.resolveContext(creatorId, businessId, input.context);
    try {
      const created = await this.prisma.conversation.create({
        data: { creatorId, businessId, ...context },
        include,
      });
      return this.toListItem(created, userId);
    } catch (err) {
      // Two concurrent starts: fall back to the row the other request created.
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
        const row = await this.prisma.conversation.findFirstOrThrow({
          where: { creatorId, businessId },
          include,
        });
        return this.toListItem(row, userId);
      }
      throw err;
    }
  }

  /** Any application, invite, offer, contract or accepted connection between the pair. */
  private async assertRelated(creatorId: string, businessId: string): Promise<void> {
    const related = await relatedCreatorIds(this.prisma, businessId, [creatorId]);
    if (!related.has(creatorId)) {
      throw new AppException(
        HttpStatus.FORBIDDEN,
        ErrorCode.FORBIDDEN,
        "You can message once there is an application, invite, offer, contract or connection between you",
      );
    }
  }

  /** Business side: whether a Message button should be live for this creator. */
  async permission(userId: string, creatorId: string): Promise<ChatPermissionView> {
    const businessId = await businessIdForUser(this.prisma, userId);
    if (!businessId) throw forbiddenStart();
    const [related, conversation] = await Promise.all([
      relatedCreatorIds(this.prisma, businessId, [creatorId]),
      this.prisma.conversation.findFirst({
        where: { creatorId, businessId },
        select: { id: true },
        orderBy: [{ lastMessageAt: "desc" }, { createdAt: "desc" }],
      }),
    ]);
    return {
      creatorId,
      canMessage: related.has(creatorId) || Boolean(conversation),
      conversationId: conversation?.id ?? null,
    };
  }

  /** Validate the context belongs to this pair; silently drop anything that does not. */
  private async resolveContext(
    creatorId: string,
    businessId: string,
    context?: StartConversationInput["context"],
  ): Promise<{ jobId?: string; contractId?: string }> {
    if (!context) return {};
    if (context.contractId) {
      const contract = await this.prisma.contract.findFirst({
        where: { id: context.contractId, creatorId, businessId },
        select: { id: true, jobId: true },
      });
      if (contract) return { contractId: contract.id, jobId: contract.jobId ?? undefined };
    }
    if (context.offerId) {
      const offer = await this.prisma.offer.findFirst({
        where: { id: context.offerId, creatorId, businessId },
        select: { contract: { select: { id: true } } },
      });
      if (offer?.contract) return { contractId: offer.contract.id };
      return {};
    }
    if (context.jobId) {
      const job = await this.prisma.job.findFirst({
        where: { id: context.jobId, businessId },
        select: { id: true },
      });
      if (job) return { jobId: job.id };
    }
    return {};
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
    const recipientIsBusiness = conversation.creator.userId === userId;
    const recipientUserId = recipientIsBusiness
      ? conversation.business.userId
      : conversation.creator.userId;

    this.realtime.server.to(`conversation:${conversationId}`).emit("message:new", view);
    this.realtime.server.to(`user:${recipientUserId}`).emit("message:new", view);

    await this.notifications.notify({
      userId: recipientUserId,
      type: NotificationType.NEW_MESSAGE,
      title: this.senderName(conversation, userId),
      body: masked.length > 140 ? `${masked.slice(0, 140)}…` : masked,
      link: `/${recipientIsBusiness ? "business" : "creator"}/messages?c=${conversationId}`,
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
          profileId: c.business.id,
          kind: "business",
          name: c.business.businessName || "Business",
          avatarUrl: this.media.publicUrl(c.business.logo),
          handle: c.business.slug,
        }
      : {
          userId: c.creator.userId,
          profileId: c.creator.id,
          kind: "creator",
          name: c.creator.displayName || c.creator.username || "Creator",
          avatarUrl: this.media.publicUrl(c.creator.avatar),
          handle: c.creator.username,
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
