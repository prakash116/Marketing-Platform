import {
  type AdminDisputeItem,
  type ContractMediaView,
  ContractStatus,
  type CursorMeta,
  type CursorQuery,
  DeliveryStatus,
  DisputeResolution,
  ErrorCode,
  formatINR,
  NotificationType,
  type ResolveDisputeInput,
} from "@aurevia/shared";
import { HttpStatus, Injectable } from "@nestjs/common";
import { AppException } from "../../common/exceptions/app.exception";
import { CacheKeys } from "../../common/cache-keys";
import { Paginated, paginateCursor, toPrismaCursor } from "../../common/utils/pagination";
import { PrismaService } from "../../infra/prisma/prisma.service";
import { RedisService } from "../../infra/redis/redis.service";
import { AuditService } from "../audit/audit.service";
import { MediaService } from "../media/media.service";
import { NotificationsService } from "../notifications/notifications.service";
import { assertTransition } from "./contract-state";
import { JobsService } from "./jobs.service";

const disputeNotFound = () =>
  new AppException(HttpStatus.NOT_FOUND, ErrorCode.PROFILE_NOT_FOUND, "Dispute not found");

/** Where each resolution leaves the contract. */
const TARGET_STATUS: Record<DisputeResolution, ContractStatus> = {
  [DisputeResolution.RESUME]: ContractStatus.ACTIVE,
  [DisputeResolution.RELEASE]: ContractStatus.APPROVED,
  [DisputeResolution.REFUND]: ContractStatus.REFUNDED,
};

/**
 * Admin side of disputes. A business raises one from the contract page (BusinessJobsService),
 * which parks the contract in DISPUTED; nothing moves until an admin decides here. The three
 * outcomes are the three edges out of DISPUTED in CONTRACT_TRANSITIONS: put the work back in
 * progress, approve it so the creator is paid out through the normal payouts-due queue, or
 * refund the business what it paid, recorded against the verified payment with the UTR of the
 * transfer back. Every decision carries a written note that both sides see.
 */
@Injectable()
export class AdminDisputesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jobs: JobsService,
    private readonly media: MediaService,
    private readonly notifications: NotificationsService,
    private readonly audit: AuditService,
    private readonly redis: RedisService,
  ) {}

  /** Open disputes, oldest first, with what the admin needs to decide each one. */
  async open(query: CursorQuery): Promise<Paginated<AdminDisputeItem, CursorMeta>> {
    const rows = await this.prisma.contractDispute.findMany({
      where: { status: "OPEN" },
      include: {
        contract: {
          include: {
            job: { select: { title: true } },
            offer: { select: { title: true } },
            creator: { select: { displayName: true, username: true } },
            business: { select: { businessName: true, userId: true } },
            payments: { where: { status: "VERIFIED" }, orderBy: { createdAt: "desc" }, take: 1 },
            _count: { select: { deliveries: true } },
          },
        },
      },
      orderBy: { createdAt: "asc" },
      ...toPrismaCursor(query),
    });
    const page = paginateCursor(rows, query);

    const mediaIds = [...new Set(page.items.flatMap((d) => d.mediaIds))];
    const mediaRows = mediaIds.length
      ? await this.prisma.mediaFile.findMany({ where: { id: { in: mediaIds } } })
      : [];
    const mediaById = new Map(
      mediaRows.map((m): [string, ContractMediaView] => [
        m.id,
        { id: m.id, url: this.media.publicUrl(m), thumbUrl: this.media.publicUrl(m, "thumb") },
      ]),
    );

    // The status each contract was in when it went DISPUTED, from the shared audit trail.
    const transitions = await this.prisma.auditLog.findMany({
      where: {
        entity: "Contract",
        action: "contract.status_changed",
        entityId: { in: page.items.map((d) => d.contractId) },
      },
      orderBy: { createdAt: "desc" },
      select: { entityId: true, data: true },
    });
    const statusBefore = new Map<string, ContractStatus>();
    for (const row of transitions) {
      const data = row.data as { from?: ContractStatus; to?: ContractStatus } | null;
      if (!row.entityId || statusBefore.has(row.entityId)) continue;
      if (data?.to === ContractStatus.DISPUTED && data.from)
        statusBefore.set(row.entityId, data.from);
    }

    const items = page.items.map((d): AdminDisputeItem => ({
      id: d.id,
      contractId: d.contractId,
      title: d.contract.job?.title ?? d.contract.offer?.title ?? "Direct offer",
      reason: d.reason,
      raisedBy: d.raisedById === d.contract.business.userId ? "BUSINESS" : "CREATOR",
      evidence: d.mediaIds
        .map((id) => mediaById.get(id))
        .filter((m): m is ContractMediaView => Boolean(m)),
      creatorName: d.contract.creator.displayName ?? d.contract.creator.username ?? "Creator",
      businessName: d.contract.business.businessName ?? "Business",
      agreedPaise: d.contract.agreedPaise,
      paidPaise: d.contract.payments[0]?.totalPaise ?? null,
      statusBefore: statusBefore.get(d.contractId) ?? null,
      deliveries: d.contract._count.deliveries,
      createdAt: d.createdAt.toISOString(),
    }));
    return new Paginated(items, page.meta);
  }

  async resolve(adminId: string, disputeId: string, input: ResolveDisputeInput): Promise<void> {
    const dispute = await this.prisma.contractDispute.findUnique({
      where: { id: disputeId },
      include: {
        contract: {
          include: {
            job: { select: { title: true } },
            offer: { select: { title: true } },
            creator: { select: { userId: true } },
            business: { select: { id: true, userId: true } },
            payments: { where: { status: "VERIFIED" }, orderBy: { createdAt: "desc" }, take: 1 },
            deliveries: {
              orderBy: { createdAt: "desc" },
              take: 1,
              select: { id: true, status: true },
            },
          },
        },
      },
    });
    if (!dispute) throw disputeNotFound();
    if (dispute.status !== "OPEN") {
      throw new AppException(
        HttpStatus.UNPROCESSABLE_ENTITY,
        ErrorCode.DISPUTE_NOT_OPEN,
        "This dispute has already been resolved",
      );
    }
    const { contract } = dispute;
    const target = TARGET_STATUS[input.resolution];
    assertTransition(contract.status, target);

    const payment = contract.payments[0];
    if (input.resolution === DisputeResolution.REFUND && !payment) {
      throw new AppException(
        HttpStatus.UNPROCESSABLE_ENTITY,
        ErrorCode.REFUND_NO_PAYMENT,
        "There is no verified payment on this contract to refund",
      );
    }
    // The schema already requires it for a refund; this keeps the type narrow below.
    const refundUtr = input.refundUtr ?? null;
    const now = new Date();
    const latestDelivery = contract.deliveries[0];

    await this.prisma.$transaction([
      this.prisma.contractDispute.update({
        where: { id: disputeId },
        data: {
          status: "RESOLVED",
          resolution: input.resolution,
          resolutionNote: input.note,
          resolvedById: adminId,
          resolvedAt: now,
        },
      }),
      this.prisma.contract.update({ where: { id: contract.id }, data: { status: target } }),
      // Releasing approves the delivery on the table, the same way a business approval does.
      ...(input.resolution === DisputeResolution.RELEASE &&
      latestDelivery?.status === DeliveryStatus.SUBMITTED
        ? [
            this.prisma.delivery.update({
              where: { id: latestDelivery.id },
              data: { status: DeliveryStatus.APPROVED },
            }),
          ]
        : []),
      ...(input.resolution === DisputeResolution.REFUND && payment && refundUtr
        ? [
            this.prisma.payment.update({
              where: { id: payment.id },
              data: { status: "REFUNDED", refundUtr, refundedById: adminId, refundedAt: now },
            }),
          ]
        : []),
    ]);

    await this.jobs.logStatusChange(adminId, contract.id, contract.status, target);
    await this.audit.log({
      actorId: adminId,
      action: "dispute.resolved",
      entity: "ContractDispute",
      entityId: disputeId,
      data: {
        contractId: contract.id,
        resolution: input.resolution,
        note: input.note,
        ...(refundUtr ? { refundUtr, refundPaise: payment?.totalPaise } : {}),
      },
    });

    const title = contract.job?.title ?? contract.offer?.title ?? "Direct offer";
    const messages = this.messages(input.resolution, title, payment?.totalPaise ?? 0, input.note);
    await this.notifications.notify({
      userId: contract.business.userId,
      type: NotificationType.DISPUTE_UPDATE,
      title: messages.title,
      body: messages.business,
      link: `/business/contracts/${contract.id}`,
    });
    await this.notifications.notify({
      userId: contract.creator.userId,
      type: NotificationType.DISPUTE_UPDATE,
      title: messages.title,
      body: messages.creator,
      link: `/creator/work/${contract.id}`,
    });
    void this.redis.cacheDel(CacheKeys.businessDashboard(contract.business.id));
  }

  private messages(
    resolution: DisputeResolution,
    title: string,
    refundPaise: number,
    note: string,
  ): { title: string; business: string; creator: string } {
    switch (resolution) {
      case DisputeResolution.RESUME:
        return {
          title: "Dispute resolved: work continues",
          business: `"${title}" is back in progress. Our note: ${note}`,
          creator: `"${title}" is back in progress. Our note: ${note}`,
        };
      case DisputeResolution.RELEASE:
        return {
          title: "Dispute resolved: work approved",
          business: `"${title}" was approved and the creator will be paid out. Our note: ${note}`,
          creator: `"${title}" was approved; your payout is on its way. Our note: ${note}`,
        };
      default:
        return {
          title: "Dispute resolved: payment refunded",
          business: `${formatINR(refundPaise)} for "${title}" is being returned to the UPI account that paid. Our note: ${note}`,
          creator: `"${title}" was closed and the business refunded. Our note: ${note}`,
        };
    }
  }
}
