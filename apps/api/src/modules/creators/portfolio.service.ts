import {
  ErrorCode,
  type ExperienceInput,
  type ExperienceView,
  PORTFOLIO_LIMITS,
  type ReorderInput,
  type TrainingInput,
  type TrainingView,
} from "@aurevia/shared";
import { HttpStatus, Injectable } from "@nestjs/common";
import { type MediaFile } from "@prisma/client";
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
type OrderedTable = "creatorExperience" | "creatorTraining";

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
    const d = this.prisma.creatorTraining;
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
