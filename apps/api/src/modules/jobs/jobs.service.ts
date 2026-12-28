import {
  type ApplyToJobInput,
  type ApplicationListQuery,
  ApplicationStatus,
  type ContractListQuery,
  type ContractMediaView,
  type ContractTimelineEntry,
  type ContractUpdateView,
  type ContractView,
  ContractStatus,
  type CursorMeta,
  type CursorQuery,
  type DeliveryView,
  ErrorCode,
  NotificationType,
  type InviteView,
  type JobDetail,
  type JobListItem,
  type PublicJobCard,
  type JobListQuery,
  InviteStatus,
  JobStatus,
  type MyApplicationView,
  type PostContractUpdateInput,
  type SubmitDeliveryInput,
} from "@aurevia/shared";
import { HttpStatus, Injectable } from "@nestjs/common";
import { type AuditLog, type Prisma } from "@prisma/client";
import { AppException } from "../../common/exceptions/app.exception";
import { publicBusinessSlug } from "../../common/utils/relations";
import { assertOwnedCount, ownedWhere } from "../../common/utils/ownership";
import { type Paginated, paginateCursor, toPrismaCursor } from "../../common/utils/pagination";
import { PrismaService } from "../../infra/prisma/prisma.service";
import { AuditService } from "../audit/audit.service";
import { NotificationsService } from "../notifications/notifications.service";
import { CreatorsService } from "../creators/creators.service";
import { MediaService } from "../media/media.service";
import { assertTransition } from "./contract-state";
import { ensureConversation } from "./ensure-conversation";
import { jobsMatchingCreator } from "./job-matching";
import { publicJobInclude, PublicJobsService } from "./public-jobs.service";
import {
  type ContractWithRelations,
  type JobWithRelations,
  contractInclude,
  jobListInclude,
} from "./jobs.include";

const jobNotFound = () =>
  new AppException(HttpStatus.NOT_FOUND, ErrorCode.PROFILE_NOT_FOUND, "Job not found");
const applicationNotFound = () =>
  new AppException(HttpStatus.NOT_FOUND, ErrorCode.PROFILE_NOT_FOUND, "Application not found");
const inviteNotFound = () =>
  new AppException(HttpStatus.NOT_FOUND, ErrorCode.PROFILE_NOT_FOUND, "Invite not found");
const contractNotFound = () =>
  new AppException(HttpStatus.NOT_FOUND, ErrorCode.PROFILE_NOT_FOUND, "Contract not found");

@Injectable()
export class JobsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly media: MediaService,
    private readonly creators: CreatorsService,
    private readonly audit: AuditService,
    private readonly notifications: NotificationsService,
    private readonly publicJobs: PublicJobsService,
  ) {}

  // ------------------------------------------------------------------ find jobs (creator)

  async listOpen(query: JobListQuery): Promise<Paginated<JobListItem, CursorMeta>> {
    const where: Prisma.JobWhereInput = {
      status: JobStatus.OPEN,
      applyBy: { gt: new Date() },
      ...(query.q ? { title: { contains: query.q, mode: "insensitive" } } : {}),
      ...(query.cityId ? { cityId: query.cityId } : {}),
      ...(query.categoryId ? { categoryIds: { has: query.categoryId } } : {}),
      ...(query.creatorTypeId ? { creatorTypeIds: { has: query.creatorTypeId } } : {}),
      ...(query.deliverable ? { deliverables: { has: query.deliverable } } : {}),
      ...(query.minBudget !== undefined ? { budgetMaxPaise: { gte: query.minBudget } } : {}),
    };
    const rows = await this.prisma.job.findMany({
      where,
      include: jobListInclude,
      orderBy: query.sort === "budget" ? { budgetMaxPaise: "desc" } : { createdAt: "desc" },
      ...toPrismaCursor(query),
    });
    return paginateCursor(
      rows.map((r) => this.toListItem(r)),
      query,
    );
  }

  async getDetail(jobId: string, creatorUserId: string | null): Promise<JobDetail> {
    const job = await this.prisma.job.findUnique({ where: { id: jobId }, include: jobListInclude });
    if (!job) throw jobNotFound();

    let myApplication: MyApplicationView | null = null;
    if (creatorUserId) {
      const creator = await this.prisma.creatorProfile.findUnique({
        where: { userId: creatorUserId },
        select: { id: true },
      });
      if (creator) {
        const application = await this.prisma.jobApplication.findUnique({
          where: { jobId_creatorId: { jobId, creatorId: creator.id } },
        });
        if (application) myApplication = this.toApplicationView(application);
      }
    }

    const referenceMedia = job.referenceMediaIds.length
      ? await this.prisma.mediaFile.findMany({ where: { id: { in: job.referenceMediaIds } } })
      : [];
    return {
      ...this.toListItem(job),
      description: job.description,
      creatorsNeeded: job.creatorsNeeded,
      deliverBy: job.deliverBy.toISOString(),
      status: job.status,
      referenceFiles: referenceMedia.map((m) => ({
        id: m.id,
        url: this.media.publicUrl(m),
        thumbUrl: this.media.publicUrl(m, "thumb"),
      })),
      myApplication,
    };
  }

  /**
   * "Jobs for you": OPEN jobs in the creator's own city (or remote), matching at least one of
   * the creator's types/categories, whose top budget covers the creator's lowest rate. Used by
   * the dedicated listing's default view and by the dashboard's 5-item preview.
   */
  async jobsForYou(creatorUserId: string, take = 5): Promise<PublicJobCard[]> {
    const creator = await this.prisma.creatorProfile.findUnique({
      where: { userId: creatorUserId },
      include: {
        types: { select: { creatorTypeId: true } },
        categories: { select: { categoryId: true } },
        rates: { select: { pricePaise: true }, orderBy: { pricePaise: "asc" }, take: 1 },
      },
    });
    if (!creator) return [];

    const typeIds = creator.types.map((t) => t.creatorTypeId);
    const categoryIds = creator.categories.map((c) => c.categoryId);
    const lowestRate = creator.rates[0]?.pricePaise ?? 0;

    const rows = await this.prisma.job.findMany({
      where: jobsMatchingCreator({
        cityId: creator.cityId,
        typeIds,
        categoryIds,
        lowestRatePaise: lowestRate,
      }),
      include: publicJobInclude,
      orderBy: { createdAt: "desc" },
      take,
    });
    // The same card as the public board, so every job list looks and links the same.
    return this.publicJobs.toCards(rows);
  }

  // ------------------------------------------------------------------ apply / withdraw

  async apply(
    creatorUserId: string,
    jobId: string,
    input: ApplyToJobInput,
  ): Promise<MyApplicationView> {
    const creator = await this.creators.findProfile(creatorUserId);
    const job = await this.prisma.job.findUnique({
      where: { id: jobId },
      include: { business: { select: { userId: true } } },
    });
    if (!job) throw jobNotFound();
    if (job.status !== JobStatus.OPEN || job.applyBy.getTime() <= Date.now()) {
      throw new AppException(
        HttpStatus.UNPROCESSABLE_ENTITY,
        ErrorCode.JOB_NOT_OPEN,
        "This job is no longer accepting applications",
      );
    }
    if (creator.status !== "ACTIVE") {
      throw new AppException(
        HttpStatus.UNPROCESSABLE_ENTITY,
        ErrorCode.PROFILE_NOT_PUBLISHABLE,
        "Finish your profile before applying to jobs",
      );
    }

    try {
      const application = await this.prisma.$transaction(async (tx) => {
        const created = await tx.jobApplication.create({
          data: {
            jobId,
            creatorId: creator.id,
            message: input.message,
            quotePaise: input.quotePaise,
          },
        });
        await ensureConversation(tx, { creatorId: creator.id, businessId: job.businessId, jobId });
        return created;
      });
      await this.notifications.notify({
        userId: job.business.userId,
        type: NotificationType.NEW_APPLICATION,
        title: "New application",
        body: `${creator.displayName ?? "A creator"} applied to "${job.title}".`,
        link: `/business/jobs/${jobId}/applicants`,
      });
      return this.toApplicationView(application);
    } catch (err) {
      if (isUniqueViolation(err)) {
        throw new AppException(
          HttpStatus.CONFLICT,
          ErrorCode.ALREADY_APPLIED,
          "You already applied to this job",
        );
      }
      throw err;
    }
  }

  async withdraw(creatorUserId: string, applicationId: string): Promise<void> {
    const creator = await this.creators.findProfile(creatorUserId);
    const result = await this.prisma.jobApplication.updateMany({
      where: {
        ...ownedWhere(applicationId, { ownerField: "creatorId", ownerId: creator.id }),
        status: ApplicationStatus.APPLIED,
      },
      data: { status: ApplicationStatus.WITHDRAWN },
    });
    if (result.count === 0) {
      // Distinguish "not yours / doesn't exist" (404, via assertOwnedCount) from "exists but
      // not withdrawable any more" (422) by checking which case we're in.
      const exists = await this.prisma.jobApplication.findFirst({
        where: ownedWhere(applicationId, { ownerField: "creatorId", ownerId: creator.id }),
      });
      if (!exists) throw applicationNotFound();
      throw new AppException(
        HttpStatus.UNPROCESSABLE_ENTITY,
        ErrorCode.APPLICATION_NOT_WITHDRAWABLE,
        "This application can no longer be withdrawn",
      );
    }
  }

  async myApplications(
    creatorUserId: string,
    query: ApplicationListQuery,
  ): Promise<Paginated<MyApplicationView & { jobTitle: string }, CursorMeta>> {
    const creator = await this.creators.findProfile(creatorUserId);
    const rows = await this.prisma.jobApplication.findMany({
      where: { creatorId: creator.id, ...(query.status ? { status: query.status } : {}) },
      include: { job: { select: { title: true } } },
      orderBy: { createdAt: "desc" },
      ...toPrismaCursor(query),
    });
    return paginateCursor(
      rows.map((r) => ({ ...this.toApplicationView(r), jobTitle: r.job?.title ?? "Direct offer" })),
      query,
    );
  }

  // ------------------------------------------------------------------ invites (creator)

  async myInvites(
    creatorUserId: string,
    query: CursorQuery,
  ): Promise<Paginated<InviteView, CursorMeta>> {
    const creator = await this.creators.findProfile(creatorUserId);
    const rows = await this.prisma.jobInvite.findMany({
      where: { creatorId: creator.id },
      include: { job: { include: jobListInclude } },
      orderBy: { createdAt: "desc" },
      ...toPrismaCursor(query),
    });
    return paginateCursor(
      rows.map((r) => ({
        id: r.id,
        job: {
          id: r.job.id,
          title: r.job?.title ?? "Direct offer",
          business: this.toListItem(r.job).business,
        },
        message: r.message,
        status: r.status,
        createdAt: r.createdAt.toISOString(),
      })),
      query,
    );
  }

  /** Kept simple per spec: accepting an invite creates (or reuses) an application already
   *  shortlisted, rather than skipping straight to a contract. */
  async acceptInvite(creatorUserId: string, inviteId: string): Promise<void> {
    const creator = await this.creators.findProfile(creatorUserId);
    // ownedWhere combines `id` with `creatorId`, which is not a declared unique constraint on
    // JobInvite, so this must be findFirst (findUnique requires an exact unique-index match).
    const invite = await this.prisma.jobInvite.findFirst({
      where: ownedWhere(inviteId, { ownerField: "creatorId", ownerId: creator.id }),
      include: { job: { include: { business: { select: { userId: true } } } } },
    });
    if (!invite) throw inviteNotFound();
    if (invite.status !== InviteStatus.PENDING) {
      throw new AppException(
        HttpStatus.UNPROCESSABLE_ENTITY,
        ErrorCode.INVITE_NOT_PENDING,
        "This invite is no longer pending",
      );
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.jobInvite.update({
        where: { id: inviteId },
        data: { status: InviteStatus.ACCEPTED },
      });
      await tx.jobApplication.upsert({
        where: { jobId_creatorId: { jobId: invite.jobId, creatorId: creator.id } },
        create: {
          jobId: invite.jobId,
          creatorId: creator.id,
          message: invite.message ?? "Accepted invite",
          quotePaise: invite.job.budgetMinPaise,
          status: ApplicationStatus.SHORTLISTED,
        },
        update: { status: ApplicationStatus.SHORTLISTED },
      });
    });
    await this.notifications.notify({
      userId: invite.job.business.userId,
      type: NotificationType.INVITE_ACCEPTED,
      title: "Invite accepted",
      body: `${creator.displayName ?? "A creator"} accepted your invite to "${invite.job.title}".`,
      link: `/business/jobs/${invite.jobId}/applicants`,
    });
  }

  async declineInvite(creatorUserId: string, inviteId: string): Promise<void> {
    const creator = await this.creators.findProfile(creatorUserId);
    const invite = await this.prisma.jobInvite.findFirst({
      where: ownedWhere(inviteId, { ownerField: "creatorId", ownerId: creator.id }),
      include: { job: { include: { business: { select: { userId: true } } } } },
    });
    const result = await this.prisma.jobInvite.updateMany({
      where: {
        ...ownedWhere(inviteId, { ownerField: "creatorId", ownerId: creator.id }),
        status: InviteStatus.PENDING,
      },
      data: { status: InviteStatus.DECLINED },
    });
    assertOwnedCount(result, "Invite");
    if (invite) {
      await this.notifications.notify({
        userId: invite.job.business.userId,
        type: NotificationType.INVITE_DECLINED,
        title: "Invite declined",
        body: `${creator.displayName ?? "A creator"} declined your invite to "${invite.job.title}".`,
        link: `/business/jobs/${invite.jobId}`,
      });
    }
  }

  // ------------------------------------------------------------------ contracts (creator)

  async myContracts(
    creatorUserId: string,
    query: ContractListQuery,
  ): Promise<Paginated<ContractView, CursorMeta>> {
    const creator = await this.creators.findProfile(creatorUserId);
    const rows = await this.prisma.contract.findMany({
      where: { creatorId: creator.id, ...(query.status ? { status: query.status } : {}) },
      include: contractInclude,
      orderBy: { createdAt: "desc" },
      ...toPrismaCursor(query),
    });
    const views = await Promise.all(rows.map((r) => this.toContractView(r)));
    return paginateCursor(views, query);
  }

  async getContractForCreator(creatorUserId: string, contractId: string): Promise<ContractView> {
    const creator = await this.creators.findProfile(creatorUserId);
    const contract = await this.prisma.contract.findFirst({
      where: ownedWhere(contractId, { ownerField: "creatorId", ownerId: creator.id }),
      include: contractInclude,
    });
    if (!contract) throw contractNotFound();
    return this.toContractView(contract);
  }

  async submitDelivery(
    creatorUserId: string,
    contractId: string,
    input: SubmitDeliveryInput,
  ): Promise<DeliveryView> {
    const creator = await this.creators.findProfile(creatorUserId);
    const contract = await this.prisma.contract.findFirst({
      where: ownedWhere(contractId, { ownerField: "creatorId", ownerId: creator.id }),
      include: {
        business: { select: { userId: true } },
        job: { select: { title: true } },
        offer: { select: { title: true } },
      },
    });
    if (!contract) throw contractNotFound();
    if (
      contract.status !== ContractStatus.ACTIVE &&
      contract.status !== ContractStatus.REVISION_REQUESTED
    ) {
      throw new AppException(
        HttpStatus.UNPROCESSABLE_ENTITY,
        ErrorCode.CONTRACT_INVALID_STATUS,
        "Work can only be submitted on an active contract or after a revision request",
      );
    }
    if (input.mediaIds.length)
      await this.media.assertUsable(creatorUserId, input.mediaIds, "SAMPLE");

    assertTransition(contract.status, ContractStatus.DELIVERED);

    const [delivery] = await this.prisma.$transaction([
      this.prisma.delivery.create({
        data: { contractId, links: input.links, mediaIds: input.mediaIds, note: input.note },
      }),
      this.prisma.contract.update({
        where: { id: contractId },
        data: { status: ContractStatus.DELIVERED },
      }),
    ]);
    await this.logStatusChange(
      creatorUserId,
      contractId,
      contract.status,
      ContractStatus.DELIVERED,
    );
    await this.notifications.notify({
      userId: contract.business.userId,
      type: NotificationType.DELIVERY_SUBMITTED,
      title: "Work delivered",
      body: `${creator.displayName ?? "The creator"} delivered "${contract.job?.title ?? contract.offer?.title ?? "Direct offer"}". Review it or request a revision.`,
      link: `/business/contracts/${contractId}`,
    });
    return this.toDeliveryView(delivery);
  }

  /** A progress note while working; the business is notified (T24). */
  async postUpdate(
    creatorUserId: string,
    contractId: string,
    input: PostContractUpdateInput,
  ): Promise<ContractUpdateView> {
    const creator = await this.creators.findProfile(creatorUserId);
    const contract = await this.prisma.contract.findFirst({
      where: ownedWhere(contractId, { ownerField: "creatorId", ownerId: creator.id }),
      include: {
        business: { select: { userId: true } },
        job: { select: { title: true } },
        offer: { select: { title: true } },
      },
    });
    if (!contract) throw contractNotFound();
    if (
      contract.status !== ContractStatus.ACTIVE &&
      contract.status !== ContractStatus.REVISION_REQUESTED
    ) {
      throw new AppException(
        HttpStatus.UNPROCESSABLE_ENTITY,
        ErrorCode.CONTRACT_INVALID_STATUS,
        "Updates can only be posted while the work is in progress",
      );
    }
    if (input.mediaIds.length)
      await this.media.assertUsable(creatorUserId, input.mediaIds, "SAMPLE");
    const update = await this.prisma.contractUpdate.create({
      data: { contractId, note: input.note, mediaIds: input.mediaIds },
    });
    await this.notifications.notify({
      userId: contract.business.userId,
      type: NotificationType.WORK_UPDATE,
      title: "Progress update",
      body: `${creator.displayName ?? "The creator"} posted an update on "${contract.job?.title ?? contract.offer?.title ?? "Direct offer"}".`,
      link: `/business/contracts/${contractId}`,
    });
    const media = await this.contractMedia(update.mediaIds);
    return {
      id: update.id,
      note: update.note,
      media: update.mediaIds
        .map((id) => media.get(id))
        .filter((m): m is ContractMediaView => Boolean(m)),
      createdAt: update.createdAt.toISOString(),
    };
  }

  // ------------------------------------------------------------------ shared helpers

  /**
   * Every Contract status change is logged here rather than tracked in its own table — it is
   * what `timeline()` below reconstructs a contract's history from. Public so the business-side
   * service (hire/review-delivery/etc., which changes the same statuses from the other side)
   * logs through the identical path instead of a second hand-kept copy.
   */
  async logStatusChange(
    actorId: string | null,
    contractId: string,
    from: ContractStatus,
    to: ContractStatus,
  ): Promise<void> {
    await this.audit.log({
      actorId,
      action: "contract.status_changed",
      entity: "Contract",
      entityId: contractId,
      data: { from, to },
    });
  }

  async toContractView(c: ContractWithRelations): Promise<ContractView> {
    const [timeline, media, conversationId] = await Promise.all([
      this.timeline(c.id, c.createdAt),
      this.contractMedia([...c.deliveries, ...c.updates].flatMap((x) => x.mediaIds)),
      c.conversations[0]?.id
        ? Promise.resolve(c.conversations[0].id)
        : this.prisma.conversation
            .findFirst({
              where: { creatorId: c.creatorId, businessId: c.businessId, jobId: c.jobId ?? null },
              select: { id: true },
            })
            .then((row) => row?.id ?? null),
    ]);
    const pick = (ids: string[]) =>
      ids.map((id) => media.get(id)).filter((m): m is ContractMediaView => Boolean(m));
    const dispute = c.disputes[0];
    return {
      id: c.id,
      job: c.job ? { id: c.job.id, title: c.job.title } : null,
      offerId: c.offerId,
      title: c.job?.title ?? c.offer?.title ?? "Direct offer",
      creator: {
        id: c.creator.id,
        username: c.creator.username,
        displayName: c.creator.displayName,
        avatarUrl: this.media.publicUrl(c.creator.avatar),
        isVerified: c.creator.verificationStatus === "VERIFIED",
      },
      business: {
        id: c.business.id,
        businessName: c.business.businessName,
        logoUrl: this.media.publicUrl(c.business.logo),
        slug: publicBusinessSlug(c.business),
      },
      brief: c.job?.description ?? c.offer?.brief ?? null,
      deliverables: c.job?.deliverables ?? c.offer?.deliverables ?? [],
      agreedPaise: c.agreedPaise,
      status: c.status,
      deliverBy: c.deliverBy.toISOString(),
      revisionCount: c.revisionCount,
      timeline,
      deliveries: c.deliveries.map((d) => this.toDeliveryView(d, pick(d.mediaIds))),
      updates: c.updates.map((u): ContractUpdateView => ({
        id: u.id,
        note: u.note,
        media: pick(u.mediaIds),
        createdAt: u.createdAt.toISOString(),
      })),
      dispute: dispute
        ? {
            reason: dispute.reason,
            status: dispute.status,
            raisedBy: dispute.raisedById === c.business.userId ? "BUSINESS" : "CREATOR",
            createdAt: dispute.createdAt.toISOString(),
            resolution: dispute.resolution,
            resolutionNote: dispute.resolutionNote,
            resolvedAt: dispute.resolvedAt?.toISOString() ?? null,
          }
        : null,
      conversationId,
      createdAt: c.createdAt.toISOString(),
    };
  }

  /** One query for every image a contract shows (deliveries + updates). */
  private async contractMedia(ids: string[]): Promise<Map<string, ContractMediaView>> {
    const unique = [...new Set(ids)];
    if (!unique.length) return new Map();
    const rows = await this.prisma.mediaFile.findMany({ where: { id: { in: unique } } });
    return new Map(
      rows.map((m) => [
        m.id,
        { id: m.id, url: this.media.publicUrl(m), thumbUrl: this.media.publicUrl(m, "thumb") },
      ]),
    );
  }

  private async timeline(contractId: string, createdAt: Date): Promise<ContractTimelineEntry[]> {
    const events = await this.prisma.auditLog.findMany({
      where: { entity: "Contract", entityId: contractId, action: "contract.status_changed" },
      orderBy: { createdAt: "asc" },
    });
    return [
      { status: ContractStatus.AWAITING_PAYMENT, at: createdAt.toISOString() },
      ...events.map((e) => this.timelineEntry(e)),
    ];
  }

  private timelineEntry(e: AuditLog): ContractTimelineEntry {
    const data = e.data as { to?: ContractStatus } | null;
    return { status: data?.to ?? ContractStatus.AWAITING_PAYMENT, at: e.createdAt.toISOString() };
  }

  toListItem(job: JobWithRelations): JobListItem {
    return {
      id: job.id,
      title: job.title,
      business: {
        id: job.business.id,
        businessName: job.business.businessName,
        logoUrl: this.media.publicUrl(job.business.logo),
        slug: publicBusinessSlug(job.business),
      },
      city: job.city ? { id: job.city.id, name: job.city.name, state: job.city.state } : null,
      deliverables: job.deliverables,
      budgetMinPaise: job.budgetMinPaise,
      budgetMaxPaise: job.budgetMaxPaise,
      applyBy: job.applyBy.toISOString(),
      createdAt: job.createdAt.toISOString(),
    };
  }

  private toApplicationView(a: {
    id: string;
    jobId: string;
    message: string;
    quotePaise: number;
    status: ApplicationStatus;
    createdAt: Date;
  }): MyApplicationView {
    return {
      id: a.id,
      jobId: a.jobId,
      message: a.message,
      quotePaise: a.quotePaise,
      status: a.status,
      createdAt: a.createdAt.toISOString(),
    };
  }

  private toDeliveryView(
    d: {
      id: string;
      contractId: string;
      links: string[];
      mediaIds: string[];
      note: string | null;
      status: string;
      feedback: string | null;
      createdAt: Date;
    },
    media: ContractMediaView[] = [],
  ): DeliveryView {
    return {
      id: d.id,
      contractId: d.contractId,
      links: d.links,
      mediaIds: d.mediaIds,
      media,
      note: d.note,
      status: d.status as DeliveryView["status"],
      feedback: d.feedback,
      createdAt: d.createdAt.toISOString(),
    };
  }
}

function isUniqueViolation(err: unknown): boolean {
  return Boolean(err && typeof err === "object" && "code" in err && err.code === "P2002");
}
