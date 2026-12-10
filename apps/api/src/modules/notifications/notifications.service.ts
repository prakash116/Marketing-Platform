import {
  type NotificationListQuery,
  type NotificationPreferencesInput,
  type NotificationPreferencesView,
  NotificationType,
  type NotificationView,
  type UnreadCountResponse,
} from "@aurevia/shared";
import { InjectQueue } from "@nestjs/bullmq";
import { Injectable, Logger } from "@nestjs/common";
import { type Notification, type Prisma } from "@prisma/client";
import { type Queue } from "bullmq";
import { assertOwnedCount, ownedWhere } from "../../common/utils/ownership";
import { type Paginated, paginateCursor, toPrismaCursor } from "../../common/utils/pagination";
import { PrismaService } from "../../infra/prisma/prisma.service";
import { QUEUES } from "../../infra/queue/queue.constants";
import { RealtimeGateway } from "../../infra/realtime/realtime.gateway";
import { RedisService } from "../../infra/redis/redis.service";
import { type NotificationEmailJobData } from "./notifications.processor";

export interface NotifyInput {
  userId: string;
  type: NotificationType;
  title: string;
  body: string;
  link?: string | null;
  /**
   * Send at most one email per key until it expires (e.g. one job-match email per creator per
   * day). The in-app notification is always written regardless.
   */
  emailOncePer?: { key: string; ttlSeconds: number };
}

/**
 * The one place every feature module calls to tell a user something happened. It always
 * writes the in-app row and pushes it live over the socket; it queues an email only when the
 * type is emailable (NEW_MESSAGE never is — chat has its own unread indicator) and the user
 * has not opted out.
 */
@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly realtime: RealtimeGateway,
    private readonly redis: RedisService,
    @InjectQueue(QUEUES.NOTIFICATIONS)
    private readonly queue: Queue<NotificationEmailJobData>,
  ) {}

  async notify(input: NotifyInput, tx?: Prisma.TransactionClient): Promise<void> {
    const db = tx ?? this.prisma;
    const notification = await db.notification.create({
      data: {
        userId: input.userId,
        type: input.type,
        title: input.title,
        body: input.body,
        link: input.link ?? null,
      },
    });

    // Pushed from inside a transaction would emit before the write is durable if the
    // transaction later rolls back; callers that notify from within a tx accept that the
    // live push and the email are best-effort anyway (see the try/catch below).
    try {
      await this.pushLive(input.userId, notification);
      await this.maybeQueueEmail(input, notification.id, db);
    } catch (err) {
      // A notification failing to push/email must never fail the request that triggered it.
      this.logger.error(
        { err, notificationId: notification.id },
        "Notification side-effect failed",
      );
    }
  }

  private async pushLive(userId: string, notification: Notification): Promise<void> {
    this.realtime.server.to(`user:${userId}`).emit("notification:new", this.toView(notification));
    const count = await this.unreadCount(userId);
    this.realtime.server.to(`user:${userId}`).emit("unread:update", { notifications: count.count });
  }

  private async maybeQueueEmail(
    input: NotifyInput,
    notificationId: string,
    db: Prisma.TransactionClient | PrismaService,
  ): Promise<void> {
    if (input.type === NotificationType.NEW_MESSAGE) return; // in-app only, by design

    const user = await db.user.findUnique({
      where: { id: input.userId },
      select: { email: true },
    });
    if (!user?.email) return; // phone-only account: nothing to email

    const pref = await db.notificationPreference.findUnique({
      where: { userId: input.userId },
      select: { emailOff: true },
    });
    if (pref?.emailOff.includes(input.type)) return;
    if (input.emailOncePer) {
      const first = await this.redis.client.set(
        `email-once:${input.emailOncePer.key}`,
        "1",
        "EX",
        input.emailOncePer.ttlSeconds,
        "NX",
      );
      if (first !== "OK") return;
    }

    await this.queue.add("send-email", {
      notificationId,
      to: user.email,
      type: input.type,
      title: input.title,
      body: input.body,
      link: input.link ?? null,
    });
  }

  async list(
    userId: string,
    query: NotificationListQuery,
  ): Promise<
    Paginated<NotificationView, { limit: number; hasMore: boolean; nextCursor: string | null }>
  > {
    const where: Prisma.NotificationWhereInput = {
      userId,
      ...(query.unread ? { readAt: null } : {}),
    };
    const rows = await this.prisma.notification.findMany({
      where,
      orderBy: { createdAt: "desc" },
      ...toPrismaCursor(query),
    });
    return paginateCursor(
      rows.map((r) => this.toView(r)),
      query,
    );
  }

  async markRead(userId: string, id: string): Promise<void> {
    const result = await this.prisma.notification.updateMany({
      where: ownedWhere(id, { ownerField: "userId", ownerId: userId }),
      data: { readAt: new Date() },
    });
    assertOwnedCount(result, "Notification");
    const count = await this.unreadCount(userId);
    this.realtime.server.to(`user:${userId}`).emit("unread:update", { notifications: count.count });
  }

  async markAllRead(userId: string): Promise<void> {
    await this.prisma.notification.updateMany({
      where: { userId, readAt: null },
      data: { readAt: new Date() },
    });
    this.realtime.server.to(`user:${userId}`).emit("unread:update", { notifications: 0 });
  }

  async unreadCount(userId: string): Promise<UnreadCountResponse> {
    const count = await this.prisma.notification.count({ where: { userId, readAt: null } });
    return { count };
  }

  async getPreferences(userId: string): Promise<NotificationPreferencesView> {
    const pref = await this.prisma.notificationPreference.findUnique({
      where: { userId },
      select: { emailOff: true },
    });
    return { emailOff: pref?.emailOff ?? [] };
  }

  async setPreferences(
    userId: string,
    input: NotificationPreferencesInput,
  ): Promise<NotificationPreferencesView> {
    const row = await this.prisma.notificationPreference.upsert({
      where: { userId },
      create: { userId, emailOff: input.emailOff },
      update: { emailOff: input.emailOff },
      select: { emailOff: true },
    });
    return { emailOff: row.emailOff };
  }

  private toView(n: Notification): NotificationView {
    return {
      id: n.id,
      type: n.type,
      title: n.title,
      body: n.body,
      link: n.link,
      readAt: n.readAt?.toISOString() ?? null,
      createdAt: n.createdAt.toISOString(),
    };
  }
}
