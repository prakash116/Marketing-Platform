import {
  ErrorCode,
  jobIdFromSlug,
  jobSlug,
  type PublicJobCard,
  type PublicJobDetail,
  type PublicJobListMeta,
  type PublicJobListQuery,
  type PublicJobReferenceFile,
  type PublicJobViewer,
  SIMILAR_JOBS_LIMIT,
} from "@aurevia/shared";
import { HttpStatus, Injectable } from "@nestjs/common";
import { type Prisma } from "@prisma/client";
import { createHash } from "node:crypto";
import { CacheKeys, CacheTtl } from "../../common/cache-keys";
import { AppException } from "../../common/exceptions/app.exception";
import { Paginated, paginateCursor, toPrismaCursor } from "../../common/utils/pagination";
import { PrismaService } from "../../infra/prisma/prisma.service";
import { RedisService } from "../../infra/redis/redis.service";
import { MediaService } from "../media/media.service";

const HOUR_MS = 60 * 60 * 1000;
const POSTED_WITHIN_MS = { "24h": 24 * HOUR_MS, "7d": 7 * 24 * HOUR_MS, "30d": 30 * 24 * HOUR_MS };

/**
 * Only the public business card is selected: never billing, address, GSTIN or contact fields.
 */
export const publicJobInclude = {
  business: {
    select: {
      businessName: true,
      slug: true,
      verificationStatus: true,
      ratingAvg: true,
      ratingCount: true,
      logo: { select: { status: true, isPrivate: true, variants: true } },
      city: { select: { name: true } },
    },
  },
  city: { select: { id: true, name: true, state: true } },
} satisfies Prisma.JobInclude;

export type PublicJobRow = Prisma.JobGetPayload<{ include: typeof publicJobInclude }>;

interface ListPage {
  items: PublicJobCard[];
  meta: PublicJobListMeta;
}

type CachedDetail = Omit<PublicJobDetail, "viewer"> & { businessUserId: string };

const jobNotFound = () =>
  new AppException(HttpStatus.NOT_FOUND, ErrorCode.PROFILE_NOT_FOUND, "Job not found");

@Injectable()
export class PublicJobsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
    private readonly media: MediaService,
  ) {}

  /** OPEN, not past applyBy, business active and not deleted. Cached 2 min per filter set. */
  async list(query: PublicJobListQuery): Promise<Paginated<PublicJobCard, PublicJobListMeta>> {
    const version = await this.redis.cacheVersion(CacheKeys.publicJobsVersion());
    const key = CacheKeys.publicJobsList(version, this.hash(query));
    const cached = await this.redis.cacheGet<ListPage>(key);
    if (cached) return new Paginated(cached.items, cached.meta);

    const where: Prisma.JobWhereInput = {
      ...this.visibleWhere(),
      ...(query.q
        ? {
            OR: [
              { title: { contains: query.q, mode: "insensitive" } },
              { description: { contains: query.q, mode: "insensitive" } },
            ],
          }
        : {}),
      ...(query.remote ? { cityId: null } : query.cityId ? { cityId: query.cityId } : {}),
      ...(query.categoryId ? { categoryIds: { has: query.categoryId } } : {}),
      ...(query.creatorTypeId ? { creatorTypeIds: { has: query.creatorTypeId } } : {}),
      ...(query.deliverable ? { deliverables: { has: query.deliverable } } : {}),
      ...(query.budgetMin !== undefined ? { budgetMaxPaise: { gte: query.budgetMin } } : {}),
      ...(query.budgetMax !== undefined ? { budgetMinPaise: { lte: query.budgetMax } } : {}),
      ...(query.postedWithin
        ? { createdAt: { gte: new Date(Date.now() - POSTED_WITHIN_MS[query.postedWithin]) } }
        : {}),
    };
    const orderBy: Prisma.JobOrderByWithRelationInput[] =
      query.sort === "budget_high"
        ? [{ budgetMaxPaise: "desc" }, { id: "asc" }]
        : query.sort === "apply_by"
          ? [{ applyBy: "asc" }, { id: "asc" }]
          : [{ createdAt: "desc" }, { id: "asc" }];

    const [rows, total] = await Promise.all([
      this.prisma.job.findMany({
        where,
        include: publicJobInclude,
        orderBy,
        ...toPrismaCursor(query),
      }),
      this.prisma.job.count({ where }),
    ]);
    const typeNames = await this.creatorTypeNames(rows.flatMap((r) => r.creatorTypeIds));
    const page = paginateCursor(
      rows.map((r) => this.toCard(r, typeNames)),
      query,
    );
    const result: ListPage = { items: page.items, meta: { ...page.meta, total } };
    await this.redis.cacheSet(key, result, CacheTtl.publicJobs);
    return new Paginated(result.items, result.meta);
  }

  async detail(slugOrId: string, viewerUserId?: string): Promise<PublicJobDetail> {
    const jobId = jobIdFromSlug(slugOrId);
    let cached = await this.redis.cacheGet<CachedDetail>(CacheKeys.publicJob(jobId));
    if (!cached) {
      const job = await this.prisma.job.findFirst({
        where: { id: jobId, ...this.visibleWhere() },
        include: {
          ...publicJobInclude,
          business: { select: { ...publicJobInclude.business.select, userId: true } },
        },
      });
      if (!job) throw jobNotFound();
      const [categories, typeNames, referenceMedia] = await Promise.all([
        this.prisma.category.findMany({
          where: { id: { in: job.categoryIds } },
          select: { name: true },
        }),
        this.creatorTypeNames(job.creatorTypeIds),
        job.referenceMediaIds.length
          ? this.prisma.mediaFile.findMany({
              where: { id: { in: job.referenceMediaIds } },
              select: { id: true, status: true, isPrivate: true, variants: true },
            })
          : Promise.resolve([]),
      ]);
      cached = {
        ...this.toCard(job, typeNames),
        description: job.description,
        creatorsNeeded: job.creatorsNeeded,
        deliverBy: job.deliverBy.toISOString(),
        categories: categories.map((c) => c.name),
        // Only READY, non-private files have a public URL; anything else is left out.
        referenceFiles: referenceMedia.flatMap((m): PublicJobReferenceFile[] => {
          const url = this.media.publicUrl(m);
          return url ? [{ id: m.id, url, thumbUrl: this.media.publicUrl(m, "thumb") }] : [];
        }),
        businessUserId: job.business.userId,
      };
      await this.redis.cacheSet(CacheKeys.publicJob(jobId), cached, CacheTtl.publicJobs);
    }
    const { businessUserId, ...body } = cached;
    return { ...body, viewer: await this.viewer(jobId, businessUserId, viewerUserId) };
  }

  /**
   * The signed-in visitor’s state for a job page (the page itself is server-rendered without
   * their token). 404s exactly like the page does.
   */
  async viewerFor(slugOrId: string, viewerUserId?: string): Promise<PublicJobViewer> {
    const jobId = jobIdFromSlug(slugOrId);
    const job = await this.prisma.job.findFirst({
      where: { id: jobId, ...this.visibleWhere() },
      select: { id: true, business: { select: { userId: true } } },
    });
    if (!job) throw jobNotFound();
    return this.viewer(job.id, job.business.userId, viewerUserId);
  }

  /**
   * Up to SIMILAR_JOBS_LIMIT other open jobs, ranked by what they share with this one:
   * creator types and categories count double, then deliverables, then the same city
   * (or both remote); newer first on a tie.
   */
  async similar(slugOrId: string): Promise<PublicJobCard[]> {
    const jobId = jobIdFromSlug(slugOrId);
    const job = await this.prisma.job.findFirst({
      where: { id: jobId, ...this.visibleWhere() },
      select: {
        id: true,
        cityId: true,
        categoryIds: true,
        creatorTypeIds: true,
        deliverables: true,
      },
    });
    if (!job) throw jobNotFound();
    const candidates = await this.prisma.job.findMany({
      where: {
        ...this.visibleWhere(),
        id: { not: job.id },
        OR: [
          { categoryIds: { hasSome: job.categoryIds } },
          { creatorTypeIds: { hasSome: job.creatorTypeIds } },
          { deliverables: { hasSome: job.deliverables } },
        ],
      },
      include: publicJobInclude,
      orderBy: [{ createdAt: "desc" }, { id: "asc" }],
      take: 40,
    });
    const overlap = <T>(a: T[], b: T[]) => a.filter((x) => b.includes(x)).length;
    const score = (c: (typeof candidates)[number]) =>
      2 * overlap(c.creatorTypeIds, job.creatorTypeIds) +
      2 * overlap(c.categoryIds, job.categoryIds) +
      overlap(c.deliverables, job.deliverables) +
      (c.cityId === job.cityId ? 1 : 0);
    // Array sort is stable, so equal scores keep the newest-first order.
    const top = candidates
      .map((c) => ({ c, s: score(c) }))
      .sort((a, b) => b.s - a.s)
      .slice(0, SIMILAR_JOBS_LIMIT)
      .map(({ c }) => c);
    const typeNames = await this.creatorTypeNames(top.flatMap((c) => c.creatorTypeIds));
    return top.map((c) => this.toCard(c, typeNames));
  }

  /** Call after any write that changes what the board or a job page shows. */
  async bust(jobId?: string): Promise<void> {
    await this.redis.bumpCacheVersion(CacheKeys.publicJobsVersion());
    if (jobId) await this.redis.cacheDel(CacheKeys.publicJob(jobId));
  }

  private visibleWhere(): Prisma.JobWhereInput {
    return {
      status: "OPEN",
      applyBy: { gt: new Date() },
      business: { deletedAt: null, status: "ACTIVE", user: { deletedAt: null } },
    };
  }

  private async viewer(
    jobId: string,
    businessUserId: string,
    viewerUserId?: string,
  ): Promise<PublicJobViewer> {
    const none = { isOwner: false, canApply: false, alreadyApplied: false, saved: false };
    if (!viewerUserId) return none;
    if (viewerUserId === businessUserId) return { ...none, isOwner: true };
    const creator = await this.prisma.creatorProfile.findUnique({
      where: { userId: viewerUserId },
      select: { id: true, status: true },
    });
    if (!creator) return none;
    const [application, saved] = await Promise.all([
      this.prisma.jobApplication.findUnique({
        where: { jobId_creatorId: { jobId, creatorId: creator.id } },
        select: { status: true },
      }),
      this.prisma.savedJob.findUnique({
        where: { creatorId_jobId: { creatorId: creator.id, jobId } },
        select: { jobId: true },
      }),
    ]);
    const alreadyApplied = !!application && application.status !== "WITHDRAWN";
    return {
      isOwner: false,
      canApply: creator.status === "ACTIVE" && !application,
      alreadyApplied,
      saved: !!saved,
    };
  }

  /** Public cards for rows loaded with `publicJobInclude` (one creator-type lookup). */
  async toCards(rows: PublicJobRow[]): Promise<PublicJobCard[]> {
    const typeNames = await this.creatorTypeNames(rows.flatMap((r) => r.creatorTypeIds));
    return rows.map((r) => this.toCard(r, typeNames));
  }

  /** id → name for the creator types referenced by a page of jobs (one query). */
  private async creatorTypeNames(ids: string[]): Promise<Map<string, string>> {
    const unique = [...new Set(ids)];
    if (unique.length === 0) return new Map();
    const types = await this.prisma.creatorType.findMany({
      where: { id: { in: unique } },
      select: { id: true, name: true },
    });
    return new Map(types.map((t) => [t.id, t.name]));
  }

  private toCard(job: PublicJobRow, typeNames: Map<string, string>): PublicJobCard {
    const b = job.business;
    return {
      id: job.id,
      slug: jobSlug(job.id, job.title),
      title: job.title,
      business: {
        name: b.businessName ?? "Business",
        slug: b.slug,
        logoUrl: this.media.publicUrl(b.logo),
        isVerified: b.verificationStatus === "VERIFIED",
        city: b.city?.name ?? null,
        rating:
          b.ratingCount > 0
            ? { average: Math.round(b.ratingAvg * 10) / 10, count: b.ratingCount }
            : null,
      },
      city: job.city,
      deliverables: job.deliverables,
      creatorTypes: job.creatorTypeIds.flatMap((id) => {
        const name = typeNames.get(id);
        return name ? [name] : [];
      }),
      budgetMinPaise: job.budgetMinPaise,
      budgetMaxPaise: job.budgetMaxPaise,
      applyBy: job.applyBy.toISOString(),
      createdAt: job.createdAt.toISOString(),
    };
  }

  private hash(query: PublicJobListQuery): string {
    return createHash("sha1").update(JSON.stringify(query)).digest("hex");
  }
}
