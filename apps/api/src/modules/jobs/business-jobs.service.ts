import {
  type ApplicantActionInput,
  type ApplicantListQuery,
  ApplicantAction,
  type ApplicantView,
  ApplicationStatus,
  type BusinessJobListQuery,
  type BusinessJobDetail,
  type BusinessJobListItem,
  type ContractView,
  ContractStatus,
  type BusinessContractListQuery,
  type CreateJobInput,
  type RaiseDisputeInput,
  type UpdateJobInput,
  type CursorMeta,
  DeliveryStatus,
  BUSINESS_CONTRACT_TAB_STATUSES,
  BUSINESS_CONTRACT_TABS,
  BUSINESS_JOB_TAB_STATUSES,
  type BusinessContractSummary,
  type BulkInviteInput,
  type BusinessJobCounts,
  type BulkInviteResult,
  type InviteCreatorInput,
  type JobDetail,
  type JobListItem,
  JobStatus,
  type ReviewDeliveryInput,
  ReviewAction,
  ErrorCode,
  InviteStatus,
  JOB_LIMITS,
  NotificationType,
} from "@aurevia/shared";
import { HttpStatus, Injectable } from "@nestjs/common";
import { AppException } from "../../common/exceptions/app.exception";
import { CacheKeys } from "../../common/cache-keys";
import { assertOwnedCount, ownedWhere } from "../../common/utils/ownership";
import { Paginated, paginateCursor, toPrismaCursor } from "../../common/utils/pagination";
import { PrismaService } from "../../infra/prisma/prisma.service";
import { RedisService } from "../../infra/redis/redis.service";
import { AuditService } from "../audit/audit.service";
import { BusinessService } from "../business/business.service";
import { MediaService } from "../media/media.service";
import { NotificationsService } from "../notifications/notifications.service";
import { assertTransition } from "./contract-state";
import { ensureConversation } from "./ensure-conversation";
import { contractInclude, jobListInclude } from "./jobs.include";
import { JobsService } from "./jobs.service";
import { JobMatchingService } from "./job-matching.service";
import { JobStatsService } from "./job-stats.service";
import { PublicJobsService } from "./public-jobs.service";

const jobNotFound = () =>
  new AppException(HttpStatus.NOT_FOUND, ErrorCode.PROFILE_NOT_FOUND, "Job not found");
const applicationNotFound = () =>
  new AppException(HttpStatus.NOT_FOUND, ErrorCode.PROFILE_NOT_FOUND, "Application not found");
const contractNotFound = () =>
  new AppException(HttpStatus.NOT_FOUND, ErrorCode.PROFILE_NOT_FOUND, "Contract not found");

@Injectable()
export class BusinessJobsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly media: MediaService,
    private readonly business: BusinessService,
    private readonly jobs: JobsService,
    private readonly notifications: NotificationsService,
    private readonly audit: AuditService,
    private readonly redis: RedisService,
    private readonly publicJobs: PublicJobsService,
    private readonly jobMatching: JobMatchingService,
    private readonly jobStats: JobStatsService,
  ) {}

  /** Dashboard counts and the public jobs board are cached; drop both after job writes. */
  private bustDashboard(businessId: string, jobId?: string): void {
    void this.redis.cacheDel(CacheKeys.businessDashboard(businessId));
    void this.publicJobs.bust(jobId);
  }

  // ------------------------------------------------------------------ post / list / close

  private async assertCity(cityId: string | null | undefined): Promise<void> {
    if (!cityId) return;
    const city = await this.prisma.city.findFirst({ where: { id: cityId, isActive: true } });
    if (!city) {
      throw new AppException(
        HttpStatus.UNPROCESSABLE_ENTITY,
        ErrorCode.VALIDATION_ERROR,
        "Unknown city",
      );
    }
  }

  private assertFutureDates(applyBy: Date, deliverBy: Date): void {
    if (applyBy.getTime() <= Date.now() || deliverBy.getTime() <= Date.now()) {
      throw new AppException(
        HttpStatus.UNPROCESSABLE_ENTITY,
        ErrorCode.VALIDATION_ERROR,
        "applyBy and deliverBy must be in the future",
      );
    }
  }

  async create(userId: string, input: CreateJobInput): Promise<JobListItem> {
    const business = await this.business.findProfile(userId);
    await this.assertCity(input.cityId);
    if (!input.saveAsDraft) this.assertFutureDates(input.applyBy, input.deliverBy);
    if (input.referenceMediaIds.length)
      await this.media.assertUsable(userId, input.referenceMediaIds, "SAMPLE");
    const job = await this.prisma.job.create({
      data: {
        businessId: business.id,
        title: input.title,
        description: input.description,
        deliverables: input.deliverables,
        creatorTypeIds: input.creatorTypeIds,
        categoryIds: input.categoryIds,
        cityId: input.cityId ?? null,
        budgetMinPaise: input.budgetMinPaise,
        budgetMaxPaise: input.budgetMaxPaise,
        creatorsNeeded: input.creatorsNeeded,
        applyBy: input.applyBy,
        deliverBy: input.deliverBy,
        referenceMediaIds: input.referenceMediaIds,
        status: input.saveAsDraft ? JobStatus.DRAFT : JobStatus.OPEN,
      },
      include: jobListInclude,
    });
    this.bustDashboard(business.id);
    if (job.status === JobStatus.OPEN) await this.jobMatching.enqueue(job.id);
    return this.jobs.toListItem(job);
  }

  /** Edit while the job has no hires and is still a draft or open. */
  async update(userId: string, jobId: string, input: UpdateJobInput): Promise<JobDetail> {
    const business = await this.business.findProfile(userId);
    const job = await this.prisma.job.findFirst({
      where: ownedWhere(jobId, { ownerField: "businessId", ownerId: business.id }),
      include: { _count: { select: { contracts: true } } },
    });
    if (!job) throw jobNotFound();
    if (
      job._count.contracts > 0 ||
      (job.status !== JobStatus.DRAFT && job.status !== JobStatus.OPEN)
    ) {
      throw new AppException(
        HttpStatus.CONFLICT,
        ErrorCode.JOB_NOT_OPEN,
        "A job can only be edited before anyone is hired",
      );
    }
    await this.assertCity(input.cityId);
    if (input.referenceMediaIds?.length)
      await this.media.assertUsable(userId, input.referenceMediaIds, "SAMPLE");
    const merged = {
      budgetMinPaise: input.budgetMinPaise ?? job.budgetMinPaise,
      budgetMaxPaise: input.budgetMaxPaise ?? job.budgetMaxPaise,
      applyBy: input.applyBy ?? job.applyBy,
      deliverBy: input.deliverBy ?? job.deliverBy,
    };
    if (merged.budgetMinPaise > merged.budgetMaxPaise) {
      throw new AppException(
        HttpStatus.UNPROCESSABLE_ENTITY,
        ErrorCode.VALIDATION_ERROR,
        "budgetMinPaise must be <= budgetMaxPaise",
      );
    }
    if (merged.applyBy.getTime() >= merged.deliverBy.getTime()) {
      throw new AppException(
        HttpStatus.UNPROCESSABLE_ENTITY,
        ErrorCode.VALIDATION_ERROR,
        "applyBy must be before deliverBy",
      );
    }
    await this.prisma.job.update({ where: { id: jobId }, data: { ...input } });
    this.bustDashboard(job.businessId, jobId);
    return this.getDetail(userId, jobId);
  }

  /** DRAFT → OPEN. */
  async publish(userId: string, jobId: string): Promise<JobDetail> {
    const business = await this.business.findProfile(userId);
    const job = await this.prisma.job.findFirst({
      where: ownedWhere(jobId, { ownerField: "businessId", ownerId: business.id }),
    });
    if (!job) throw jobNotFound();
    if (job.status !== JobStatus.DRAFT) {
      throw new AppException(
        HttpStatus.CONFLICT,
        ErrorCode.JOB_NOT_OPEN,
        "Only a draft can be published",
      );
    }
    this.assertFutureDates(job.applyBy, job.deliverBy);
    await this.prisma.job.update({ where: { id: jobId }, data: { status: JobStatus.OPEN } });
    this.bustDashboard(business.id, jobId);
    await this.jobMatching.enqueue(jobId);
    return this.getDetail(userId, jobId);
  }

  /** Copy everything into a fresh DRAFT (dates included; edit before publishing). */
  async duplicate(userId: string, jobId: string): Promise<JobDetail> {
    const business = await this.business.findProfile(userId);
    const job = await this.prisma.job.findFirst({
      where: ownedWhere(jobId, { ownerField: "businessId", ownerId: business.id }),
    });
    if (!job) throw jobNotFound();
    const copy = await this.prisma.job.create({
      data: {
        businessId: business.id,
        title: `Copy of ${job.title}`.slice(0, 120),
        description: job.description,
        deliverables: job.deliverables,
        creatorTypeIds: job.creatorTypeIds,
        categoryIds: job.categoryIds,
        cityId: job.cityId,
        budgetMinPaise: job.budgetMinPaise,
        budgetMaxPaise: job.budgetMaxPaise,
        creatorsNeeded: job.creatorsNeeded,
        applyBy: job.applyBy,
        deliverBy: job.deliverBy,
        referenceMediaIds: job.referenceMediaIds,
        status: JobStatus.DRAFT,
      },
    });
    return this.getDetail(userId, copy.id);
  }

  /** Cancel a job nobody was hired for; with hires, close it instead. */
  async cancel(userId: string, jobId: string): Promise<void> {
    const business = await this.business.findProfile(userId);
    const job = await this.prisma.job.findFirst({
      where: ownedWhere(jobId, { ownerField: "businessId", ownerId: business.id }),
      include: { _count: { select: { contracts: true } } },
    });
    if (!job) throw jobNotFound();
    if (job._count.contracts > 0) {
      throw new AppException(
        HttpStatus.CONFLICT,
        ErrorCode.JOB_NOT_OPEN,
        "Creators are already hired; close the job instead",
      );
    }
    await this.prisma.job.update({ where: { id: jobId }, data: { status: JobStatus.CANCELLED } });
    this.bustDashboard(business.id, jobId);
  }

  /** A business only ever sees detail for its own job — unlike `JobsService.getDetail`, which
   *  is also how a creator browses any OPEN job, this one is ownership-scoped. */
  async getDetail(userId: string, jobId: string): Promise<BusinessJobDetail> {
    const business = await this.business.findProfile(userId);
    const job = await this.prisma.job.findFirst({
      where: ownedWhere(jobId, { ownerField: "businessId", ownerId: business.id }),
      include: jobListInclude,
    });
    if (!job) throw jobNotFound();

    const referenceMedia = job.referenceMediaIds.length
      ? await this.prisma.mediaFile.findMany({ where: { id: { in: job.referenceMediaIds } } })
      : [];
    return {
      ...this.jobs.toListItem(job),
      description: job.description,
      creatorsNeeded: job.creatorsNeeded,
      deliverBy: job.deliverBy.toISOString(),
      status: job.status,
      referenceFiles: referenceMedia.map((m) => ({
        id: m.id,
        url: this.media.publicUrl(m),
        thumbUrl: this.media.publicUrl(m, "thumb"),
      })),
      myApplication: null,
      stats: await this.jobStats.forJob(job.id),
      creatorTypeIds: job.creatorTypeIds,
      categoryIds: job.categoryIds,
    };
  }

  async listMine(
    userId: string,
    query: BusinessJobListQuery,
  ): Promise<Paginated<BusinessJobListItem, CursorMeta>> {
    const business = await this.business.findProfile(userId);
    const rows = await this.prisma.job.findMany({
      where: {
        businessId: business.id,
        ...(query.status
          ? { status: query.status }
          : query.tab
            ? { status: { in: BUSINESS_JOB_TAB_STATUSES[query.tab] } }
            : {}),
      },
      include: { ...jobListInclude, _count: { select: { applications: true } } },
      orderBy: { createdAt: "desc" },
      ...toPrismaCursor(query),
    });
    const stats = await this.jobStats.forJobs(rows.map((r) => r.id));
    return paginateCursor(
      rows.map((r) => ({
        ...this.jobs.toListItem(r),
        applicantCount: r._count.applications,
        status: r.status,
        stats: stats.get(r.id) ?? { views: 0, applications: 0, shortlisted: 0, hired: 0 },
      })),
      query,
    );
  }

  /** How many of my jobs sit in each list tab. */
  async counts(userId: string): Promise<BusinessJobCounts> {
    const business = await this.business.findProfile(userId);
    const groups = await this.prisma.job.groupBy({
      by: ["status"],
      where: { businessId: business.id },
      _count: { _all: true },
    });
    const byStatus = new Map(groups.map((g) => [g.status, g._count._all]));
    const sum = (statuses: JobStatus[]) =>
      statuses.reduce((n, status) => n + (byStatus.get(status) ?? 0), 0);
    return {
      open: sum(BUSINESS_JOB_TAB_STATUSES.open),
      draft: sum(BUSINESS_JOB_TAB_STATUSES.draft),
      closed: sum(BUSINESS_JOB_TAB_STATUSES.closed),
    };
  }

  async close(userId: string, jobId: string): Promise<void> {
    const business = await this.business.findProfile(userId);
    const result = await this.prisma.job.updateMany({
      where: ownedWhere(jobId, { ownerField: "businessId", ownerId: business.id }),
      data: { status: JobStatus.CLOSED },
    });
    assertOwnedCount(result, "Job");
    this.bustDashboard(business.id, jobId);
  }

  // ------------------------------------------------------------------ applicants / hire

  async applicants(
    userId: string,
    jobId: string,
    query: ApplicantListQuery,
  ): Promise<Paginated<ApplicantView, CursorMeta>> {
    const business = await this.business.findProfile(userId);
    const job = await this.prisma.job.findFirst({
      where: ownedWhere(jobId, { ownerField: "businessId", ownerId: business.id }),
    });
    if (!job) throw jobNotFound();

    // Applicants per job are bounded (hundreds at most), so the whole set is fetched, rated,
    // sorted in memory and cut at the cursor - which keeps the rating sort honest without a
    // raw-SQL path.
    const rows = await this.prisma.jobApplication.findMany({
      where: { jobId, ...(query.status ? { status: query.status } : {}) },
      include: {
        creator: {
          select: {
            id: true,
            username: true,
            displayName: true,
            avatarMediaId: true,
            totalFollowers: true,
            verificationStatus: true,
            avatar: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });
    const ratings = await this.prisma.contractReview.groupBy({
      by: ["creatorId"],
      where: { creatorId: { in: rows.map((r) => r.creatorId) } },
      _avg: { rating: true },
      _count: true,
    });
    const ratingByCreator = new Map(
      ratings.map((r) => [
        r.creatorId,
        { average: Math.round((r._avg.rating ?? 0) * 10) / 10, count: r._count },
      ]),
    );
    const sorted = [...rows].sort((a, b) => {
      switch (query.sort) {
        case "quote_low":
          return a.quotePaise - b.quotePaise;
        case "quote_high":
          return b.quotePaise - a.quotePaise;
        case "followers":
          return b.creator.totalFollowers - a.creator.totalFollowers;
        case "rating": {
          const ra = ratingByCreator.get(a.creatorId);
          const rb = ratingByCreator.get(b.creatorId);
          return (rb?.average ?? -1) - (ra?.average ?? -1) || (rb?.count ?? 0) - (ra?.count ?? 0);
        }
        case "newest":
          return b.createdAt.getTime() - a.createdAt.getTime();
      }
    });
    const start = query.cursor ? sorted.findIndex((r) => r.id === query.cursor) + 1 : 0;
    const pageRows = sorted.slice(start, start + query.limit);
    const hasMore = start + query.limit < sorted.length;
    const items: ApplicantView[] = pageRows.map((a) => ({
      applicationId: a.id,
      creator: {
        id: a.creator.id,
        username: a.creator.username,
        displayName: a.creator.displayName,
        avatarUrl: this.media.publicUrl(a.creator.avatar),
        totalFollowers: a.creator.totalFollowers,
        isVerified: a.creator.verificationStatus === "VERIFIED",
        rating: ratingByCreator.get(a.creatorId) ?? null,
      },
      message: a.message,
      quotePaise: a.quotePaise,
      status: a.status,
      createdAt: a.createdAt.toISOString(),
    }));
    return new Paginated(items, {
      limit: query.limit,
      hasMore,
      nextCursor: hasMore ? (pageRows.at(-1)?.id ?? null) : null,
    });
  }

  async actOnApplicant(
    userId: string,
    jobId: string,
    applicationId: string,
    input: ApplicantActionInput,
  ): Promise<void> {
    const business = await this.business.findProfile(userId);
    const job = await this.prisma.job.findFirst({
      where: ownedWhere(jobId, { ownerField: "businessId", ownerId: business.id }),
    });
    if (!job) throw jobNotFound();

    const application = await this.prisma.jobApplication.findFirst({
      where: { id: applicationId, jobId },
      include: { creator: { select: { userId: true } } },
    });
    if (!application) throw applicationNotFound();

    if (input.action === ApplicantAction.SHORTLIST) {
      await this.prisma.jobApplication.update({
        where: { id: applicationId },
        data: { status: ApplicationStatus.SHORTLISTED },
      });
      await this.notifications.notify({
        userId: application.creator.userId,
        type: NotificationType.APPLICATION_SHORTLISTED,
        title: "You've been shortlisted!",
        body: `${job.title} — the business wants to move forward.`,
        link: `/creator/jobs/${jobId}`,
      });
      return;
    }

    if (input.action === ApplicantAction.REJECT) {
      await this.prisma.jobApplication.update({
        where: { id: applicationId },
        data: { status: ApplicationStatus.REJECTED },
      });
      await this.notifications.notify({
        userId: application.creator.userId,
        type: NotificationType.APPLICATION_REJECTED,
        title: "Application update",
        body: `Your application for "${job.title}" was not selected this time.`,
        link: `/creator/jobs/${jobId}`,
      });
      return;
    }

    const hired = await this.prisma.contract.count({ where: { jobId } });
    if (hired >= job.creatorsNeeded) {
      throw new AppException(
        HttpStatus.CONFLICT,
        ErrorCode.JOB_NOT_OPEN,
        "All the creators this job asked for are already hired",
      );
    }

    // HIRE: create the contract, mark the application HIRED, and reject the remaining open
    // applicants once the job has all the creators it asked for.
    await this.prisma.$transaction(async (tx) => {
      await tx.jobApplication.update({
        where: { id: applicationId },
        data: { status: ApplicationStatus.HIRED },
      });
      const contract = await tx.contract.create({
        data: {
          jobId,
          creatorId: application.creatorId,
          businessId: business.id,
          agreedPaise: application.quotePaise,
          deliverBy: job.deliverBy,
          status: ContractStatus.AWAITING_PAYMENT,
        },
      });
      await ensureConversation(tx, {
        creatorId: application.creatorId,
        businessId: business.id,
        jobId,
        contractId: contract.id,
      });
      const hiredCount = await tx.contract.count({ where: { jobId } });
      if (hiredCount >= job.creatorsNeeded) {
        await tx.job.update({ where: { id: jobId }, data: { status: JobStatus.IN_PROGRESS } });
      }
    });

    await this.notifications.notify({
      userId: application.creator.userId,
      type: NotificationType.HIRED,
      title: "You've been hired!",
      body: `You were hired for "${job.title}". Waiting for the business's payment.`,
      link: `/creator/jobs`,
    });
    this.bustDashboard(business.id, jobId);
  }

  // ------------------------------------------------------------------ invites

  async invite(userId: string, jobId: string, input: InviteCreatorInput): Promise<void> {
    const business = await this.business.findProfile(userId);
    const job = await this.prisma.job.findFirst({
      where: ownedWhere(jobId, { ownerField: "businessId", ownerId: business.id }),
    });
    if (!job) throw jobNotFound();

    const creator = await this.prisma.creatorProfile.findUnique({ where: { id: input.creatorId } });
    if (!creator) {
      throw new AppException(
        HttpStatus.NOT_FOUND,
        ErrorCode.PROFILE_NOT_FOUND,
        "Creator not found",
      );
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.jobInvite.upsert({
        where: { jobId_creatorId: { jobId, creatorId: input.creatorId } },
        create: {
          jobId,
          creatorId: input.creatorId,
          message: input.message,
          status: InviteStatus.PENDING,
        },
        update: { status: InviteStatus.PENDING, message: input.message },
      });
      await ensureConversation(tx, { creatorId: input.creatorId, businessId: business.id, jobId });
    });
    await this.notifications.notify({
      userId: creator.userId,
      type: NotificationType.INVITE_RECEIVED,
      title: "You've been invited to a job",
      body: job.title,
      link: "/creator/jobs/invites",
    });
  }

  /**
   * T21: invite many creators (a shortlist) to one of my open jobs in one go. Creators who
   * already applied or already hold a pending invite are skipped, so nobody is notified twice.
   */
  async inviteMany(
    userId: string,
    jobId: string,
    input: BulkInviteInput,
  ): Promise<BulkInviteResult> {
    const business = await this.business.findProfile(userId);
    const job = await this.prisma.job.findFirst({
      where: ownedWhere(jobId, { ownerField: "businessId", ownerId: business.id }),
    });
    if (!job) throw jobNotFound();
    if (job.status !== JobStatus.OPEN) {
      throw new AppException(
        HttpStatus.CONFLICT,
        ErrorCode.CONFLICT,
        "Only an open job can take invites",
      );
    }

    const ids = input.creatorIds;
    const [creators, pendingInvites, applications] = await Promise.all([
      this.prisma.creatorProfile.findMany({
        where: { id: { in: ids }, status: "ACTIVE", user: { deletedAt: null } },
        select: { id: true, userId: true },
      }),
      this.prisma.jobInvite.findMany({
        where: { jobId, creatorId: { in: ids }, status: InviteStatus.PENDING },
        select: { creatorId: true },
      }),
      this.prisma.jobApplication.findMany({
        where: { jobId, creatorId: { in: ids }, status: { not: ApplicationStatus.WITHDRAWN } },
        select: { creatorId: true },
      }),
    ]);
    const found = new Map(creators.map((c) => [c.id, c]));
    const applied = new Set(applications.map((a) => a.creatorId));
    const pending = new Set(pendingInvites.map((i) => i.creatorId));

    const result: BulkInviteResult = {
      invited: [],
      alreadyInvited: [],
      alreadyApplied: [],
      notFound: [],
    };
    const toInvite: { id: string; userId: string }[] = [];
    for (const id of ids) {
      const creator = found.get(id);
      if (!creator) result.notFound.push(id);
      else if (applied.has(id)) result.alreadyApplied.push(id);
      else if (pending.has(id)) result.alreadyInvited.push(id);
      else toInvite.push(creator);
    }
    if (!toInvite.length) return result;

    await this.prisma.$transaction(
      async (tx) => {
        for (const creator of toInvite) {
          await tx.jobInvite.upsert({
            where: { jobId_creatorId: { jobId, creatorId: creator.id } },
            create: {
              jobId,
              creatorId: creator.id,
              message: input.message,
              status: InviteStatus.PENDING,
            },
            update: { status: InviteStatus.PENDING, message: input.message },
          });
          await ensureConversation(tx, { creatorId: creator.id, businessId: business.id, jobId });
        }
      },
      { timeout: 30_000 },
    );
    await Promise.all(
      toInvite.map((creator) =>
        this.notifications.notify({
          userId: creator.userId,
          type: NotificationType.INVITE_RECEIVED,
          title: "You've been invited to a job",
          body: job.title,
          link: "/creator/jobs/invites",
        }),
      ),
    );
    result.invited = toInvite.map((c) => c.id);
    return result;
  }

  // ------------------------------------------------------------------ contracts / delivery review

  async contractsForJob(userId: string, jobId: string): Promise<ContractView[]> {
    const business = await this.business.findProfile(userId);
    const job = await this.prisma.job.findFirst({
      where: ownedWhere(jobId, { ownerField: "businessId", ownerId: business.id }),
    });
    if (!job) throw jobNotFound();
    const rows = await this.prisma.contract.findMany({
      where: { jobId },
      include: contractInclude,
    });
    return Promise.all(rows.map((r) => this.jobs.toContractView(r)));
  }

  async getContractForBusiness(userId: string, contractId: string): Promise<ContractView> {
    const business = await this.business.findProfile(userId);
    const contract = await this.prisma.contract.findFirst({
      where: ownedWhere(contractId, { ownerField: "businessId", ownerId: business.id }),
      include: contractInclude,
    });
    if (!contract) throw contractNotFound();
    return this.jobs.toContractView(contract);
  }

  async reviewDelivery(
    userId: string,
    contractId: string,
    input: ReviewDeliveryInput,
  ): Promise<void> {
    const business = await this.business.findProfile(userId);
    const contract = await this.prisma.contract.findFirst({
      where: ownedWhere(contractId, { ownerField: "businessId", ownerId: business.id }),
      include: { job: { select: { title: true } }, creator: { select: { userId: true } } },
    });
    if (!contract) throw contractNotFound();
    if (contract.status !== ContractStatus.DELIVERED) {
      throw new AppException(
        HttpStatus.UNPROCESSABLE_ENTITY,
        ErrorCode.CONTRACT_INVALID_STATUS,
        "Only a delivered contract can be reviewed",
      );
    }

    const latestDelivery = await this.prisma.delivery.findFirst({
      where: { contractId },
      orderBy: { createdAt: "desc" },
    });

    if (input.action === ReviewAction.APPROVE) {
      assertTransition(contract.status, ContractStatus.APPROVED);
      await this.prisma.$transaction([
        this.prisma.contract.update({
          where: { id: contractId },
          data: { status: ContractStatus.APPROVED },
        }),
        ...(latestDelivery
          ? [
              this.prisma.delivery.update({
                where: { id: latestDelivery.id },
                data: { status: DeliveryStatus.APPROVED },
              }),
            ]
          : []),
      ]);
      await this.jobs.logStatusChange(userId, contractId, contract.status, ContractStatus.APPROVED);
      await this.notifications.notify({
        userId: contract.creator.userId,
        type: NotificationType.WORK_APPROVED,
        title: "Your work was approved!",
        body: `"${contract.job?.title ?? "Direct offer"}" — payout is on its way.`,
        link: "/creator/earnings",
      });
      return;
    }

    // REQUEST_REVISION
    if (contract.revisionCount >= JOB_LIMITS.maxRevisions) {
      throw new AppException(
        HttpStatus.UNPROCESSABLE_ENTITY,
        ErrorCode.REVISION_LIMIT_REACHED,
        `Maximum of ${JOB_LIMITS.maxRevisions} revisions already used`,
      );
    }
    assertTransition(contract.status, ContractStatus.REVISION_REQUESTED);
    await this.prisma.$transaction([
      this.prisma.contract.update({
        where: { id: contractId },
        data: { status: ContractStatus.REVISION_REQUESTED, revisionCount: { increment: 1 } },
      }),
      ...(latestDelivery
        ? [
            this.prisma.delivery.update({
              where: { id: latestDelivery.id },
              data: { status: DeliveryStatus.REVISION_REQUESTED, feedback: input.feedback },
            }),
          ]
        : []),
    ]);
    await this.jobs.logStatusChange(
      userId,
      contractId,
      contract.status,
      ContractStatus.REVISION_REQUESTED,
    );
    await this.notifications.notify({
      userId: contract.creator.userId,
      type: NotificationType.REVISION_REQUESTED,
      title: "A revision was requested",
      body: input.feedback ?? `Changes requested for "${contract.job?.title ?? "Direct offer"}"`,
      link: `/creator/work/${contractId}`,
    });
  }

  // ------------------------------------------------------------------ contracts (T8)

  async listContracts(
    userId: string,
    query: BusinessContractListQuery,
  ): Promise<Paginated<ContractView, CursorMeta>> {
    const business = await this.business.findProfile(userId);
    const rows = await this.prisma.contract.findMany({
      where: {
        businessId: business.id,
        ...(query.status
          ? { status: query.status }
          : query.tab
            ? { status: { in: BUSINESS_CONTRACT_TAB_STATUSES[query.tab] } }
            : {}),
        ...(query.creatorId ? { creatorId: query.creatorId } : {}),
      },
      include: contractInclude,
      orderBy: { createdAt: "desc" },
      ...toPrismaCursor(query),
    });
    const page = paginateCursor(rows, query);
    const items = await Promise.all(page.items.map((r) => this.jobs.toContractView(r)));
    return new Paginated(items, page.meta);
  }

  async contractSummary(userId: string, creatorId?: string): Promise<BusinessContractSummary> {
    const business = await this.business.findProfile(userId);
    const [groups, creators] = await Promise.all([
      this.prisma.contract.groupBy({
        by: ["status"],
        where: { businessId: business.id, ...(creatorId ? { creatorId } : {}) },
        _count: { _all: true },
      }),
      this.prisma.creatorProfile.findMany({
        where: { contracts: { some: { businessId: business.id } } },
        select: { id: true, displayName: true, username: true },
        orderBy: { displayName: "asc" },
      }),
    ]);
    const byStatus = new Map(groups.map((g) => [g.status, g._count._all]));
    const counts = Object.fromEntries(
      BUSINESS_CONTRACT_TABS.map((tab) => [
        tab,
        BUSINESS_CONTRACT_TAB_STATUSES[tab].reduce((n, st) => n + (byStatus.get(st) ?? 0), 0),
      ]),
    ) as BusinessContractSummary["counts"];
    return {
      counts,
      creators: creators.map((c) => ({ id: c.id, name: c.displayName ?? c.username ?? "" })),
    };
  }

  /** Cancel is only possible before any payment is submitted. */
  async cancelContract(userId: string, contractId: string): Promise<void> {
    const business = await this.business.findProfile(userId);
    const contract = await this.prisma.contract.findFirst({
      where: ownedWhere(contractId, { ownerField: "businessId", ownerId: business.id }),
      include: {
        job: { select: { title: true } },
        offer: { select: { title: true } },
        creator: { select: { userId: true } },
      },
    });
    if (!contract) throw contractNotFound();
    if (contract.status !== ContractStatus.AWAITING_PAYMENT) {
      throw new AppException(
        HttpStatus.CONFLICT,
        ErrorCode.CONTRACT_INVALID_STATUS,
        "A contract can only be cancelled before payment",
      );
    }
    assertTransition(contract.status, ContractStatus.CANCELLED);
    await this.prisma.contract.update({
      where: { id: contractId },
      data: { status: ContractStatus.CANCELLED },
    });
    await this.jobs.logStatusChange(userId, contractId, contract.status, ContractStatus.CANCELLED);
    await this.notifications.notify({
      userId: contract.creator.userId,
      type: NotificationType.WORK_UPDATE,
      title: "Contract cancelled",
      body: `"${contract.job?.title ?? contract.offer?.title ?? "Direct offer"}" was cancelled before payment.`,
      link: "/creator/work",
    });
  }

  /**
   * Raise a dispute (business side). Stored OPEN with the reason and evidence; the contract
   * moves to DISPUTED. TODO(admin): resolution ships with the super-admin screens.
   */
  async raiseDispute(userId: string, contractId: string, input: RaiseDisputeInput): Promise<void> {
    const business = await this.business.findProfile(userId);
    const contract = await this.prisma.contract.findFirst({
      where: ownedWhere(contractId, { ownerField: "businessId", ownerId: business.id }),
      include: {
        job: { select: { title: true } },
        offer: { select: { title: true } },
        creator: { select: { userId: true } },
      },
    });
    if (!contract) throw contractNotFound();
    assertTransition(contract.status, ContractStatus.DISPUTED);
    if (input.mediaIds.length) await this.media.assertUsable(userId, input.mediaIds, "SAMPLE");
    await this.prisma.$transaction([
      this.prisma.contractDispute.create({
        data: { contractId, raisedById: userId, reason: input.reason, mediaIds: input.mediaIds },
      }),
      this.prisma.contract.update({
        where: { id: contractId },
        data: { status: ContractStatus.DISPUTED },
      }),
    ]);
    await this.jobs.logStatusChange(userId, contractId, contract.status, ContractStatus.DISPUTED);
    await this.notifications.notify({
      userId: contract.creator.userId,
      type: NotificationType.DISPUTE_UPDATE,
      title: "A dispute was raised",
      body: `"${contract.job?.title ?? contract.offer?.title ?? "Direct offer"}" — our team will look into it.`,
      link: `/creator/work/${contractId}`,
    });
  }
}
