import {
  type ApplicantActionInput,
  ApplicantAction,
  type ApplicantView,
  ApplicationStatus,
  type BusinessJobListQuery,
  type ContractView,
  ContractStatus,
  type CreateJobInput,
  type CursorMeta,
  DeliveryStatus,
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
import { assertOwnedCount, ownedWhere } from "../../common/utils/ownership";
import { Paginated, paginateCursor, toPrismaCursor } from "../../common/utils/pagination";
import { PrismaService } from "../../infra/prisma/prisma.service";
import { AuditService } from "../audit/audit.service";
import { BusinessService } from "../business/business.service";
import { MediaService } from "../media/media.service";
import { NotificationsService } from "../notifications/notifications.service";
import { assertTransition } from "./contract-state";
import { ensureConversation } from "./ensure-conversation";
import { contractInclude, jobListInclude } from "./jobs.include";
import { JobsService } from "./jobs.service";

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
  ) {}

  // ------------------------------------------------------------------ post / list / close

  async create(userId: string, input: CreateJobInput): Promise<JobListItem> {
    const business = await this.business.findProfile(userId);
    if (input.cityId) {
      const city = await this.prisma.city.findFirst({
        where: { id: input.cityId, isActive: true },
      });
      if (!city) {
        throw new AppException(
          HttpStatus.UNPROCESSABLE_ENTITY,
          ErrorCode.VALIDATION_ERROR,
          "Unknown city",
        );
      }
    }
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
        status: JobStatus.OPEN,
      },
      include: jobListInclude,
    });
    return this.jobs.toListItem(job);
  }

  /** A business only ever sees detail for its own job — unlike `JobsService.getDetail`, which
   *  is also how a creator browses any OPEN job, this one is ownership-scoped. */
  async getDetail(userId: string, jobId: string): Promise<JobDetail> {
    const business = await this.business.findProfile(userId);
    const job = await this.prisma.job.findFirst({
      where: ownedWhere(jobId, { ownerField: "businessId", ownerId: business.id }),
      include: jobListInclude,
    });
    if (!job) throw jobNotFound();

    return {
      ...this.jobs.toListItem(job),
      description: job.description,
      creatorsNeeded: job.creatorsNeeded,
      deliverBy: job.deliverBy.toISOString(),
      status: job.status,
      myApplication: null,
    };
  }

  async listMine(
    userId: string,
    query: BusinessJobListQuery,
  ): Promise<Paginated<JobListItem & { applicantCount: number; status: JobStatus }, CursorMeta>> {
    const business = await this.business.findProfile(userId);
    const rows = await this.prisma.job.findMany({
      where: { businessId: business.id, ...(query.status ? { status: query.status } : {}) },
      include: { ...jobListInclude, _count: { select: { applications: true } } },
      orderBy: { createdAt: "desc" },
      ...toPrismaCursor(query),
    });
    return paginateCursor(
      rows.map((r) => ({
        ...this.jobs.toListItem(r),
        applicantCount: r._count.applications,
        status: r.status,
      })),
      query,
    );
  }

  async close(userId: string, jobId: string): Promise<void> {
    const business = await this.business.findProfile(userId);
    const result = await this.prisma.job.updateMany({
      where: ownedWhere(jobId, { ownerField: "businessId", ownerId: business.id }),
      data: { status: JobStatus.CLOSED },
    });
    assertOwnedCount(result, "Job");
  }

  // ------------------------------------------------------------------ applicants / hire

  async applicants(
    userId: string,
    jobId: string,
    query: { cursor?: string; limit: number },
  ): Promise<Paginated<ApplicantView, CursorMeta>> {
    const business = await this.business.findProfile(userId);
    const job = await this.prisma.job.findFirst({
      where: ownedWhere(jobId, { ownerField: "businessId", ownerId: business.id }),
    });
    if (!job) throw jobNotFound();

    const rows = await this.prisma.jobApplication.findMany({
      where: { jobId },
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
      ...toPrismaCursor(query),
    });
    // paginateCursor needs `.id` on each row to compute nextCursor, so it runs on the raw rows
    // first and the view mapping happens after, reusing the same cursor meta it produced.
    const page = paginateCursor(rows, query);
    const items: ApplicantView[] = page.items.map((a) => ({
      applicationId: a.id,
      creator: {
        id: a.creator.id,
        username: a.creator.username,
        displayName: a.creator.displayName,
        avatarUrl: this.media.publicUrl(a.creator.avatar),
        totalFollowers: a.creator.totalFollowers,
        isVerified: a.creator.verificationStatus === "VERIFIED",
      },
      message: a.message,
      quotePaise: a.quotePaise,
      status: a.status,
      createdAt: a.createdAt.toISOString(),
    }));
    return new Paginated(items, page.meta);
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
        body: `"${contract.job.title}" — payout is on its way.`,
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
      body: input.feedback ?? `Changes requested for "${contract.job.title}"`,
      link: `/creator/work/${contractId}`,
    });
  }
}
