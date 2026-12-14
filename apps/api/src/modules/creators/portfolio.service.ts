import {
  ErrorCode,
  type ExperienceInput,
  type ExperienceView,
  PORTFOLIO_LIMITS,
  type CreatorSampleView,
  type ImportableContract,
  PORTFOLIO_ACCENTS,
  type PortfolioScore,
  type PortfolioSettingsView,
  type UpdatePortfolioSettingsInput,
  computePortfolioScore,
  normalizeSections,
  type ReorderInput,
  type TrainingInput,
  type TrainingView,
  type UpdateWorkItemInput,
  WORK_ITEM_LIMITS,
  type WorkItemInput,
  detectPlatform,
  workMetricsSchema,
} from "@aurevia/shared";
import { HttpStatus, Injectable } from "@nestjs/common";
import { type ContractStatus, type MediaFile, Prisma } from "@prisma/client";
import { CacheKeys } from "../../common/cache-keys";
import { AppException } from "../../common/exceptions/app.exception";
import { PrismaService } from "../../infra/prisma/prisma.service";
import { RedisService } from "../../infra/redis/redis.service";
import { MediaService } from "../media/media.service";
import { CreatorsService } from "./creators.service";

const notFound = (what: string) =>
  new AppException(HttpStatus.NOT_FOUND, ErrorCode.PROFILE_NOT_FOUND, `${what} not found`);

const limitReached = (message: string) =>
  new AppException(HttpStatus.UNPROCESSABLE_ENTITY, ErrorCode.LIMIT_REACHED, message);

const invalidIds = () =>
  new AppException(
    HttpStatus.UNPROCESSABLE_ENTITY,
    ErrorCode.VALIDATION_ERROR,
    "ids must list every item exactly once",
    [{ path: "ids", message: "ids must list every item exactly once", code: "invalid_value" }],
  );

/** Tables with a creator-scoped dense `order` column that the reorder/compact helpers manage. */
type OrderedTable = "creatorExperience" | "creatorTraining" | "creatorSample";

/** Contract statuses that count as a finished project. */
const COMPLETED: ContractStatus[] = ["APPROVED", "PAYOUT_PENDING", "PAID_OUT"];

const workItemInclude = { media: true, thumbnail: true } satisfies Prisma.CreatorSampleInclude;
type WorkItemRow = Prisma.CreatorSampleGetPayload<{ include: typeof workItemInclude }>;

const toDate = (iso: string) => new Date(`${iso}T00:00:00.000Z`);
const toIso = (d: Date | null) => (d ? d.toISOString().slice(0, 10) : null);

/**
 * Portfolio sections the creator edits from the dashboard: experience, training, work items and
 * the settings. Every method is ownership-scoped through the caller's user id, and every write
 * drops the public profile cache.
 */
@Injectable()
export class PortfolioService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
    private readonly media: MediaService,
    private readonly creators: CreatorsService,
  ) {}

  // ------------------------------------------------------------------ experience

  async listExperience(userId: string): Promise<ExperienceView[]> {
    const profile = await this.creators.findProfile(userId);
    const rows = await this.prisma.creatorExperience.findMany({
      where: { creatorId: profile.id },
      include: { logo: true },
      orderBy: { order: "asc" },
    });
    return rows.map((r) => this.experienceView(r));
  }

  async addExperience(userId: string, input: ExperienceInput): Promise<ExperienceView[]> {
    const profile = await this.creators.findProfile(userId);
    if (input.logoMediaId) await this.media.assertUsable(userId, [input.logoMediaId], "LOGO");
    await this.prisma.$transaction(async (tx) => {
      const count = await tx.creatorExperience.count({ where: { creatorId: profile.id } });
      if (count >= PORTFOLIO_LIMITS.experiencesMax) {
        throw limitReached(`You can add up to ${PORTFOLIO_LIMITS.experiencesMax} experiences`);
      }
      await tx.creatorExperience.create({
        data: { creatorId: profile.id, ...this.experienceData(input), order: count },
      });
    });
    await this.bust(profile.username);
    return this.listExperience(userId);
  }

  async updateExperience(
    userId: string,
    id: string,
    input: ExperienceInput,
  ): Promise<ExperienceView[]> {
    const profile = await this.creators.findProfile(userId);
    if (input.logoMediaId) await this.media.assertUsable(userId, [input.logoMediaId], "LOGO");
    const { count } = await this.prisma.creatorExperience.updateMany({
      where: { id, creatorId: profile.id },
      data: this.experienceData(input),
    });
    if (!count) throw notFound("Experience");
    await this.bust(profile.username);
    return this.listExperience(userId);
  }

  async deleteExperience(userId: string, id: string): Promise<ExperienceView[]> {
    const profile = await this.creators.findProfile(userId);
    const { count } = await this.prisma.creatorExperience.deleteMany({
      where: { id, creatorId: profile.id },
    });
    if (!count) throw notFound("Experience");
    await this.compact("creatorExperience", profile.id);
    await this.bust(profile.username);
    return this.listExperience(userId);
  }

  async reorderExperience(userId: string, input: ReorderInput): Promise<ExperienceView[]> {
    const profile = await this.creators.findProfile(userId);
    await this.reorder("creatorExperience", profile.id, input.ids);
    await this.bust(profile.username);
    return this.listExperience(userId);
  }

  private experienceData(input: ExperienceInput) {
    return {
      title: input.title,
      organisation: input.organisation,
      type: input.type,
      startDate: toDate(input.startDate),
      endDate: input.isCurrent || !input.endDate ? null : toDate(input.endDate),
      isCurrent: input.isCurrent,
      location: input.location ?? null,
      description: input.description ?? null,
      logoMediaId: input.logoMediaId ?? null,
    };
  }

  private experienceView(r: {
    id: string;
    title: string;
    organisation: string;
    type: ExperienceView["type"];
    startDate: Date;
    endDate: Date | null;
    isCurrent: boolean;
    location: string | null;
    description: string | null;
    logo: MediaFile | null;
    order: number;
  }): ExperienceView {
    return {
      id: r.id,
      title: r.title,
      organisation: r.organisation,
      type: r.type,
      startDate: toIso(r.startDate) ?? "",
      endDate: toIso(r.endDate),
      isCurrent: r.isCurrent,
      location: r.location,
      description: r.description,
      logoUrl: this.media.publicUrl(r.logo),
      order: r.order,
    };
  }

  // ------------------------------------------------------------------ training

  async listTraining(userId: string): Promise<TrainingView[]> {
    const profile = await this.creators.findProfile(userId);
    const rows = await this.prisma.creatorTraining.findMany({
      where: { creatorId: profile.id },
      include: { certificate: true },
      orderBy: { order: "asc" },
    });
    return rows.map((r) => this.trainingView(r));
  }

  async addTraining(userId: string, input: TrainingInput): Promise<TrainingView[]> {
    const profile = await this.creators.findProfile(userId);
    if (input.certificateMediaId) {
      await this.media.assertUsable(userId, [input.certificateMediaId], "CERTIFICATE");
    }
    await this.prisma.$transaction(async (tx) => {
      const count = await tx.creatorTraining.count({ where: { creatorId: profile.id } });
      if (count >= PORTFOLIO_LIMITS.trainingsMax) {
        throw limitReached(`You can add up to ${PORTFOLIO_LIMITS.trainingsMax} trainings`);
      }
      await tx.creatorTraining.create({
        data: { creatorId: profile.id, ...this.trainingData(input), order: count },
      });
    });
    await this.bust(profile.username);
    return this.listTraining(userId);
  }

  async updateTraining(userId: string, id: string, input: TrainingInput): Promise<TrainingView[]> {
    const profile = await this.creators.findProfile(userId);
    if (input.certificateMediaId) {
      await this.media.assertUsable(userId, [input.certificateMediaId], "CERTIFICATE");
    }
    const { count } = await this.prisma.creatorTraining.updateMany({
      where: { id, creatorId: profile.id },
      data: this.trainingData(input),
    });
    if (!count) throw notFound("Training");
    await this.bust(profile.username);
    return this.listTraining(userId);
  }

  async deleteTraining(userId: string, id: string): Promise<TrainingView[]> {
    const profile = await this.creators.findProfile(userId);
    const { count } = await this.prisma.creatorTraining.deleteMany({
      where: { id, creatorId: profile.id },
    });
    if (!count) throw notFound("Training");
    await this.compact("creatorTraining", profile.id);
    await this.bust(profile.username);
    return this.listTraining(userId);
  }

  async reorderTraining(userId: string, input: ReorderInput): Promise<TrainingView[]> {
    const profile = await this.creators.findProfile(userId);
    await this.reorder("creatorTraining", profile.id, input.ids);
    await this.bust(profile.username);
    return this.listTraining(userId);
  }

  private trainingData(input: TrainingInput) {
    return {
      name: input.name,
      institute: input.institute,
      year: input.year,
      credentialUrl: input.credentialUrl ?? null,
      certificateMediaId: input.certificateMediaId ?? null,
    };
  }

  private trainingView(r: {
    id: string;
    name: string;
    institute: string;
    year: number;
    credentialUrl: string | null;
    certificate: MediaFile | null;
    order: number;
  }): TrainingView {
    return {
      id: r.id,
      name: r.name,
      institute: r.institute,
      year: r.year,
      credentialUrl: r.credentialUrl,
      certificateUrl: this.media.publicUrl(r.certificate),
      certificateThumbUrl: this.media.publicUrl(r.certificate, "thumb"),
      order: r.order,
    };
  }

  // ------------------------------------------------------------------ work items

  async listWorkItems(userId: string): Promise<CreatorSampleView[]> {
    const profile = await this.creators.findProfile(userId);
    const rows = await this.prisma.creatorSample.findMany({
      where: { creatorId: profile.id },
      include: workItemInclude,
      orderBy: { order: "asc" },
    });
    return rows.map((r) => this.workItemView(r));
  }

  async addWorkItem(userId: string, input: WorkItemInput): Promise<CreatorSampleView[]> {
    const profile = await this.creators.findProfile(userId);
    await this.assertWorkMedia(userId, input);
    if (input.contractId) await this.assertOwnCompletedContract(profile.id, input.contractId);

    await this.prisma.$transaction(async (tx) => {
      const count = await tx.creatorSample.count({ where: { creatorId: profile.id } });
      if (count >= WORK_ITEM_LIMITS.max) {
        throw limitReached(`You can add up to ${WORK_ITEM_LIMITS.max} work items`);
      }
      if (input.isFeatured) await this.assertFeaturedRoom(tx, profile.id);
      await tx.creatorSample.create({
        data: { creatorId: profile.id, ...this.workItemCreateData(input), order: count },
      });
    });
    await this.bust(profile.username);
    await this.creators.refresh(profile.id);
    return this.listWorkItems(userId);
  }

  async updateWorkItem(
    userId: string,
    id: string,
    input: UpdateWorkItemInput,
  ): Promise<CreatorSampleView[]> {
    const profile = await this.creators.findProfile(userId);
    if (input.thumbnailMediaId) {
      await this.media.assertUsable(userId, [input.thumbnailMediaId], "SAMPLE");
    }
    if (input.contractId) await this.assertOwnCompletedContract(profile.id, input.contractId);

    await this.prisma.$transaction(async (tx) => {
      const existing = await tx.creatorSample.findFirst({
        where: { id, creatorId: profile.id },
        select: { id: true, isFeatured: true, kind: true },
      });
      if (!existing) throw notFound("Work item");
      if (input.isFeatured && !existing.isFeatured) await this.assertFeaturedRoom(tx, profile.id);
      await tx.creatorSample.update({
        where: { id },
        data: {
          title: input.title,
          brandName: input.brandName,
          category: input.category,
          metrics: input.metrics === null ? Prisma.JsonNull : input.metrics,
          publishedAt:
            input.publishedAt === undefined
              ? undefined
              : input.publishedAt === null
                ? null
                : toDate(input.publishedAt),
          isFeatured: input.isFeatured,
          contractId: input.contractId,
          // IMAGE items draw their thumb from the media itself; a thumbnail only applies to links.
          thumbnailMediaId: existing.kind === "IMAGE" ? undefined : input.thumbnailMediaId,
        },
      });
    });
    await this.bust(profile.username);
    return this.listWorkItems(userId);
  }

  async deleteWorkItem(userId: string, id: string): Promise<CreatorSampleView[]> {
    const profile = await this.creators.findProfile(userId);
    const { count } = await this.prisma.creatorSample.deleteMany({
      where: { id, creatorId: profile.id },
    });
    if (!count) throw notFound("Work item");
    await this.compact("creatorSample", profile.id);
    await this.bust(profile.username);
    await this.creators.refresh(profile.id);
    return this.listWorkItems(userId);
  }

  async reorderWorkItems(userId: string, input: ReorderInput): Promise<CreatorSampleView[]> {
    const profile = await this.creators.findProfile(userId);
    await this.reorder("creatorSample", profile.id, input.ids);
    await this.bust(profile.username);
    return this.listWorkItems(userId);
  }

  /** Completed projects, newest first, flagged when already in the portfolio. */
  async importableContracts(userId: string): Promise<ImportableContract[]> {
    const profile = await this.creators.findProfile(userId);
    const [contracts, imported] = await Promise.all([
      this.prisma.contract.findMany({
        where: { creatorId: profile.id, status: { in: COMPLETED } },
        include: {
          job: { select: { title: true } },
          business: { select: { businessName: true, logo: true } },
        },
        orderBy: { updatedAt: "desc" },
        take: 50,
      }),
      this.prisma.creatorSample.findMany({
        where: { creatorId: profile.id, contractId: { not: null } },
        select: { contractId: true },
      }),
    ]);
    const done = new Set(imported.map((s) => s.contractId));
    return contracts.map((c) => ({
      contractId: c.id,
      jobTitle: c.job?.title ?? "Direct offer",
      clientName: c.business.businessName ?? "Client",
      clientLogoUrl: this.media.publicUrl(c.business.logo),
      completedAt: c.updatedAt.toISOString(),
      imported: done.has(c.id),
    }));
  }

  private async assertWorkMedia(userId: string, input: WorkItemInput): Promise<void> {
    if (input.kind === "IMAGE") {
      await this.media.assertUsable(userId, [input.mediaId], "SAMPLE");
    } else if (input.thumbnailMediaId) {
      await this.media.assertUsable(userId, [input.thumbnailMediaId], "SAMPLE");
    }
  }

  private async assertOwnCompletedContract(creatorId: string, contractId: string): Promise<void> {
    const found = await this.prisma.contract.count({
      where: { id: contractId, creatorId, status: { in: COMPLETED } },
    });
    if (!found) {
      throw new AppException(
        HttpStatus.UNPROCESSABLE_ENTITY,
        ErrorCode.VALIDATION_ERROR,
        "Only your own completed projects can be linked",
        [
          {
            path: "contractId",
            message: "not a completed project of yours",
            code: "invalid_value",
          },
        ],
      );
    }
  }

  private async assertFeaturedRoom(tx: Prisma.TransactionClient, creatorId: string): Promise<void> {
    const featured = await tx.creatorSample.count({ where: { creatorId, isFeatured: true } });
    if (featured >= WORK_ITEM_LIMITS.featuredMax) {
      throw limitReached(`You can feature up to ${WORK_ITEM_LIMITS.featuredMax} work items`);
    }
  }

  private workItemCreateData(
    input: WorkItemInput,
  ): Omit<Prisma.CreatorSampleUncheckedCreateInput, "creatorId"> {
    const common = {
      kind: input.kind,
      title: input.title,
      brandName: input.brandName ?? null,
      category: input.category ?? null,
      metrics: input.metrics ?? undefined,
      publishedAt: input.publishedAt ? toDate(input.publishedAt) : null,
      isFeatured: input.isFeatured,
      contractId: input.contractId ?? null,
    };
    switch (input.kind) {
      case "IMAGE":
        return { ...common, mediaId: input.mediaId };
      case "CAMPAIGN":
        return {
          ...common,
          url: input.url ?? null,
          platform: input.platform ?? (input.url ? detectPlatform(input.url) : null),
          thumbnailMediaId: input.thumbnailMediaId ?? null,
        };
      default:
        return {
          ...common,
          url: input.url,
          platform: detectPlatform(input.url),
          thumbnailMediaId: input.thumbnailMediaId ?? null,
        };
    }
  }

  private workItemView(r: WorkItemRow): CreatorSampleView {
    const metrics = workMetricsSchema.safeParse(r.metrics);
    return {
      id: r.id,
      kind: r.kind,
      media: r.media
        ? {
            id: r.media.id,
            status: r.media.status,
            url: this.media.publicUrl(r.media),
            thumbUrl: this.media.publicUrl(r.media, "thumb"),
          }
        : null,
      thumbnail: r.thumbnail
        ? {
            id: r.thumbnail.id,
            status: r.thumbnail.status,
            url: this.media.publicUrl(r.thumbnail),
            thumbUrl: this.media.publicUrl(r.thumbnail, "thumb"),
          }
        : null,
      url: r.url,
      title: r.title,
      brandName: r.brandName,
      platform: r.platform,
      category: r.category,
      metrics: metrics.success ? metrics.data : null,
      publishedAt: toIso(r.publishedAt),
      isFeatured: r.isFeatured,
      contractId: r.contractId,
      order: r.order,
    };
  }

  // ------------------------------------------------------------------ settings & score

  async getSettings(userId: string): Promise<PortfolioSettingsView> {
    const profile = await this.creators.findProfile(userId);
    const row = await this.prisma.portfolioSettings.upsert({
      where: { creatorId: profile.id },
      create: { creatorId: profile.id },
      update: {},
    });
    return this.settingsView(row);
  }

  async updateSettings(
    userId: string,
    input: UpdatePortfolioSettingsInput,
  ): Promise<PortfolioSettingsView> {
    const profile = await this.creators.findProfile(userId);
    const row = await this.prisma.portfolioSettings.upsert({
      where: { creatorId: profile.id },
      create: { creatorId: profile.id, ...this.settingsData(input) },
      update: this.settingsData(input),
    });
    await this.bust(profile.username);
    return this.settingsView(row);
  }

  async score(userId: string): Promise<PortfolioScore> {
    const profile = await this.creators.findProfile(userId);
    const counts = await this.prisma.creatorProfile.findUniqueOrThrow({
      where: { id: profile.id },
      select: {
        avatarMediaId: true,
        coverMediaId: true,
        headline: true,
        bio: true,
        _count: {
          select: {
            types: true,
            categories: true,
            platforms: true,
            samples: true,
            experiences: true,
            trainings: true,
            rates: true,
          },
        },
      },
    });
    return computePortfolioScore({
      hasAvatar: Boolean(counts.avatarMediaId),
      hasCover: Boolean(counts.coverMediaId),
      headline: counts.headline,
      bio: counts.bio,
      niche: counts._count.types + counts._count.categories,
      platforms: counts._count.platforms,
      workItems: counts._count.samples,
      experiences: counts._count.experiences,
      trainings: counts._count.trainings,
      rates: counts._count.rates,
    });
  }

  private settingsData(input: UpdatePortfolioSettingsInput) {
    return {
      // Stored normalised, so the DB never holds a partial or stale list.
      sections: input.sections === undefined ? undefined : normalizeSections(input.sections),
      showClientNames: input.showClientNames,
      showFollowerCounts: input.showFollowerCounts,
      themeAccent: input.themeAccent,
    };
  }

  private settingsView(row: {
    sections: unknown;
    showClientNames: boolean;
    showFollowerCounts: boolean;
    themeAccent: string;
    updatedAt: Date;
  }): PortfolioSettingsView {
    const accent = PORTFOLIO_ACCENTS.find((a) => a === row.themeAccent) ?? "primary";
    return {
      sections: normalizeSections(row.sections),
      showClientNames: row.showClientNames,
      showFollowerCounts: row.showFollowerCounts,
      themeAccent: accent,
      updatedAt: row.updatedAt.toISOString(),
    };
  }

  // ------------------------------------------------------------------ shared helpers

  /**
   * The two ordered tables are different Prisma delegates, so a union-typed delegate is not
   * callable. Each gets a tiny adapter with the two calls the helpers need.
   */
  private ordered(table: OrderedTable, creatorId: string) {
    const where = { creatorId };
    const select = { id: true } as const;
    if (table === "creatorExperience") {
      const d = this.prisma.creatorExperience;
      return {
        ids: () => d.findMany({ where, orderBy: { order: "asc" }, select }),
        setOrder: (id: string, order: number) => d.update({ where: { id }, data: { order } }),
      };
    }
    if (table === "creatorTraining") {
      const d = this.prisma.creatorTraining;
      return {
        ids: () => d.findMany({ where, orderBy: { order: "asc" }, select }),
        setOrder: (id: string, order: number) => d.update({ where: { id }, data: { order } }),
      };
    }
    const d = this.prisma.creatorSample;
    return {
      ids: () => d.findMany({ where, orderBy: { order: "asc" }, select }),
      setOrder: (id: string, order: number) => d.update({ where: { id }, data: { order } }),
    };
  }

  /**
   * Apply a full new order. `ids` must be exactly the creator's items, so a stale editor (an
   * item added or removed in another tab) gets a 422 instead of silently dropping rows.
   */
  private async reorder(table: OrderedTable, creatorId: string, ids: string[]): Promise<void> {
    const rows = this.ordered(table, creatorId);
    const current = new Set((await rows.ids()).map((e) => e.id));
    if (ids.length !== current.size || !ids.every((id) => current.has(id))) throw invalidIds();
    await this.prisma.$transaction(ids.map((id, order) => rows.setOrder(id, order)));
  }

  /** Keep `order` dense (0..n-1) after a delete. */
  private async compact(table: OrderedTable, creatorId: string): Promise<void> {
    const rows = this.ordered(table, creatorId);
    const remaining = await rows.ids();
    await this.prisma.$transaction(remaining.map((r, order) => rows.setOrder(r.id, order)));
  }

  private async bust(username: string | null): Promise<void> {
    if (username) await this.redis.cacheDel(CacheKeys.publicCreator(username));
  }
}
