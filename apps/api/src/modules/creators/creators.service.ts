import {
  CREATOR_LIMITS,
  type CreateSampleInput,
  type UpdatePortfolioProfileInput,
  type CreatePlatformInput,
  type CreatorMe,
  ErrorCode,
  ONBOARDING_STEPS,
  type PayoutInput,
  type PayoutView,
  type RatesInput,
  type UpdateCreatorInput,
  type UpdatePlatformInput,
  type UsernameAvailability,
  type VerificationRequestInput,
  type VerificationView,
  detectPlatform,
  isPlatformUrl,
} from "@aurevia/shared";
import { HttpStatus, Injectable } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { CacheKeys } from "../../common/cache-keys";
import { AppException } from "../../common/exceptions/app.exception";
import { type RequestMeta } from "../../common/utils/request-meta";
import { FieldEncryptionService } from "../../infra/crypto/field-encryption.service";
import { PrismaService } from "../../infra/prisma/prisma.service";
import { RedisService } from "../../infra/redis/redis.service";
import { AuditService } from "../audit/audit.service";
import { MediaService } from "../media/media.service";
import { computeCompletion, isPublishable } from "./completion";
import { type CreatorWithRelations, creatorCountsSelect, creatorInclude } from "./creator.include";
import { CreatorSerializer } from "./creator.serializer";
import { checkUsername, usernameCandidates } from "./username";

type Db = Prisma.TransactionClient | PrismaService;

const notFound = (what = "Creator profile") =>
  new AppException(HttpStatus.NOT_FOUND, ErrorCode.PROFILE_NOT_FOUND, `${what} not found`);

const limitReached = (message: string) =>
  new AppException(HttpStatus.UNPROCESSABLE_ENTITY, ErrorCode.LIMIT_REACHED, message);

@Injectable()
export class CreatorsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
    private readonly media: MediaService,
    private readonly crypto: FieldEncryptionService,
    private readonly serializer: CreatorSerializer,
    private readonly audit: AuditService,
  ) {}

  // ------------------------------------------------------------------ reads

  async loadFull(where: Prisma.CreatorProfileWhereUniqueInput, db: Db = this.prisma) {
    const profile = await db.creatorProfile.findUnique({ where, include: creatorInclude });
    if (!profile) throw notFound();
    return profile;
  }

  async getMe(userId: string): Promise<CreatorMe> {
    const profile = await this.loadFull({ userId });
    return this.serializer.toMe(profile, await this.verificationScreenshots(profile));
  }

  // Dashboard aggregation (stats, jobs-for-you, pending actions, recent messages/notifications)
  // lives in DashboardService, which composes this module with Jobs/Chat/Notifications/
  // ProfileViews — see modules/dashboard/dashboard.service.ts.

  // ------------------------------------------------------------------ basic info

  async updateBasic(userId: string, input: UpdateCreatorInput): Promise<CreatorMe> {
    const profile = await this.findProfile(userId);
    if (input.cityId) {
      const city = await this.prisma.city.findFirst({
        where: { id: input.cityId, isActive: true },
      });
      if (!city) throw this.invalidField("cityId", "Unknown city");
    }
    if (input.avatarMediaId) await this.media.assertUsable(userId, [input.avatarMediaId], "AVATAR");
    if (input.coverMediaId) await this.media.assertUsable(userId, [input.coverMediaId], "COVER");

    await this.prisma.creatorProfile.update({
      where: { id: profile.id },
      data: {
        displayName: input.displayName,
        bio: input.bio,
        cityId: input.cityId,
        languages: input.languages,
        avatarMediaId: input.avatarMediaId,
        coverMediaId: input.coverMediaId,
        gender: input.gender,
        dateOfBirth:
          input.dateOfBirth === undefined
            ? undefined
            : input.dateOfBirth === null
              ? null
              : new Date(`${input.dateOfBirth}T00:00:00Z`),
      },
    });
    return this.refreshAndGet(profile.id, userId);
  }

  // ------------------------------------------------------------------ username

  async usernameAvailability(input: string, userId: string): Promise<UsernameAvailability> {
    const check = checkUsername(input);
    const suggestion = () => this.suggestUsername(input);
    if (!check.ok) {
      return {
        username: check.username,
        available: false,
        reason: check.reason,
        suggestion: await suggestion(),
      };
    }
    const owner = await this.prisma.creatorProfile.findUnique({
      where: { username: check.username },
      select: { userId: true },
    });
    if (owner && owner.userId !== userId) {
      return {
        username: check.username,
        available: false,
        reason: "TAKEN",
        suggestion: await suggestion(),
      };
    }
    return { username: check.username, available: true };
  }

  private async suggestUsername(input: string): Promise<string | undefined> {
    const candidates = usernameCandidates(input);
    const taken = new Set(
      (
        await this.prisma.creatorProfile.findMany({
          where: { username: { in: candidates } },
          select: { username: true },
        })
      ).map((p) => p.username),
    );
    return candidates.find((c) => !taken.has(c));
  }

  async setUsername(userId: string, input: string, meta: RequestMeta): Promise<CreatorMe> {
    const check = checkUsername(input);
    if (!check.ok) {
      throw check.reason === "RESERVED"
        ? new AppException(
            HttpStatus.UNPROCESSABLE_ENTITY,
            ErrorCode.USERNAME_RESERVED,
            "This username is reserved",
          )
        : this.invalidField("username", "Invalid username");
    }
    const profile = await this.loadFull({ userId });
    if (profile.username === check.username) return this.serializer.toMe(profile);

    const nextChange = this.serializer.usernameChangeAvailableAt(profile);
    if (nextChange) {
      throw new AppException(
        HttpStatus.TOO_MANY_REQUESTS,
        ErrorCode.USERNAME_CHANGE_TOO_SOON,
        `You can change your username once every ${CREATOR_LIMITS.usernameChangeDays} days`,
        { availableAt: nextChange },
      );
    }

    try {
      await this.prisma.creatorProfile.update({
        where: { id: profile.id },
        data: { username: check.username, usernameChangedAt: new Date() },
      });
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
        throw new AppException(
          HttpStatus.CONFLICT,
          ErrorCode.USERNAME_TAKEN,
          "This username is taken",
          {
            suggestion: await this.suggestUsername(check.username),
          },
        );
      }
      throw err;
    }
    if (profile.username) await this.redis.cacheDel(CacheKeys.publicCreator(profile.username));
    await this.audit.log({
      actorId: userId,
      action: "creator.username_changed",
      entity: "CreatorProfile",
      entityId: profile.id,
      data: { from: profile.username, to: check.username },
      ip: meta.ip,
    });
    return this.refreshAndGet(profile.id, userId);
  }

  /** Portfolio hero/about fields (headline, availability, work modes, audience). */
  async updatePortfolioProfile(
    userId: string,
    input: UpdatePortfolioProfileInput,
  ): Promise<CreatorMe> {
    const profile = await this.findProfile(userId);
    const busy = (input.availability ?? profile.availability) === "BUSY";
    await this.prisma.creatorProfile.update({
      where: { id: profile.id },
      data: {
        headline: input.headline,
        availability: input.availability,
        availableFrom:
          input.availableFrom === undefined
            ? busy
              ? undefined
              : null
            : input.availableFrom === null
              ? null
              : new Date(input.availableFrom),
        workModes: input.workModes,
        audience:
          input.audience === undefined
            ? undefined
            : input.audience === null
              ? Prisma.JsonNull
              : input.audience,
      },
    });
    return this.refreshAndGet(profile.id, userId);
  }

  // ------------------------------------------------------------------ onboarding

  async setOnboardingStep(
    userId: string,
    step: number,
  ): Promise<{ onboardingStep: number; onboardingCompleted: boolean }> {
    const profile = await this.findProfile(userId);
    const completing = step >= ONBOARDING_STEPS && !profile.onboardingCompletedAt;
    const updated = await this.prisma.creatorProfile.update({
      where: { id: profile.id },
      data: { onboardingStep: step, onboardingCompletedAt: completing ? new Date() : undefined },
    });
    return {
      onboardingStep: updated.onboardingStep,
      onboardingCompleted: Boolean(updated.onboardingCompletedAt),
    };
  }

  // ------------------------------------------------------------------ platforms

  async addPlatform(userId: string, input: CreatePlatformInput): Promise<CreatorMe> {
    const profile = await this.findProfile(userId);
    await this.prisma.$transaction(async (tx) => {
      const count = await tx.creatorPlatform.count({ where: { creatorId: profile.id } });
      if (count >= CREATOR_LIMITS.platformsMax) {
        throw limitReached(`You can add up to ${CREATOR_LIMITS.platformsMax} platforms`);
      }
      try {
        await tx.creatorPlatform.create({
          data: {
            creatorId: profile.id,
            platform: input.platform,
            handle: input.handle,
            url: input.url,
            followers: input.followers,
            avgViews: input.avgViews ?? null,
            isPrimary: input.isPrimary ?? count === 0,
          },
        });
      } catch (err) {
        throw this.platformConflict(err);
      }
      await this.normalisePrimary(tx, profile.id, input.isPrimary ? "latest" : undefined);
    });
    return this.refreshAndGet(profile.id, userId);
  }

  async updatePlatform(
    userId: string,
    platformId: string,
    input: UpdatePlatformInput,
  ): Promise<CreatorMe> {
    const profile = await this.findProfile(userId);
    const existing = await this.prisma.creatorPlatform.findFirst({
      where: { id: platformId, creatorId: profile.id },
    });
    if (!existing) throw notFound("Platform");
    const platform = input.platform ?? existing.platform;
    const url = input.url ?? existing.url;
    if (!isPlatformUrl(platform, url))
      throw this.invalidField("url", "URL does not match the selected platform");

    await this.prisma.$transaction(async (tx) => {
      try {
        await tx.creatorPlatform.update({
          where: { id: existing.id },
          data: {
            platform,
            url,
            handle: input.handle,
            followers: input.followers,
            avgViews: input.avgViews,
            isPrimary: input.isPrimary,
          },
        });
      } catch (err) {
        throw this.platformConflict(err);
      }
      await this.normalisePrimary(
        tx,
        profile.id,
        input.isPrimary ? { id: existing.id } : undefined,
      );
    });
    return this.refreshAndGet(profile.id, userId);
  }

  async deletePlatform(userId: string, platformId: string): Promise<CreatorMe> {
    const profile = await this.findProfile(userId);
    const { count } = await this.prisma.creatorPlatform.deleteMany({
      where: { id: platformId, creatorId: profile.id },
    });
    if (!count) throw notFound("Platform");
    await this.normalisePrimary(this.prisma, profile.id);
    return this.refreshAndGet(profile.id, userId);
  }

  /** Exactly one primary platform: the requested one, else keep the current, else most followers. */
  private async normalisePrimary(
    db: Db,
    creatorId: string,
    preferred?: { id: string } | "latest",
  ): Promise<void> {
    const platforms = await db.creatorPlatform.findMany({
      where: { creatorId },
      orderBy: [{ followers: "desc" }, { createdAt: "asc" }],
    });
    if (!platforms.length) return;
    let primaryId: string | undefined;
    if (preferred === "latest") {
      primaryId = [...platforms].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())[0]!
        .id;
    } else if (preferred) {
      primaryId = preferred.id;
    } else {
      primaryId = platforms.find((p) => p.isPrimary)?.id ?? platforms[0]!.id;
    }
    await db.creatorPlatform.updateMany({
      where: { creatorId, id: { not: primaryId } },
      data: { isPrimary: false },
    });
    await db.creatorPlatform.update({ where: { id: primaryId }, data: { isPrimary: true } });
  }

  private platformConflict(err: unknown): unknown {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      return new AppException(
        HttpStatus.CONFLICT,
        ErrorCode.CONFLICT,
        "You already added this handle for this platform",
      );
    }
    return err;
  }

  // ------------------------------------------------------------------ types & categories

  async setTypes(userId: string, ids: string[]): Promise<CreatorMe> {
    const profile = await this.findProfile(userId);
    const found = await this.prisma.creatorType.count({
      where: { id: { in: ids }, isActive: true },
    });
    if (found !== ids.length) throw this.invalidField("ids", "Unknown creator type");
    await this.prisma.$transaction([
      this.prisma.creatorProfileType.deleteMany({ where: { creatorId: profile.id } }),
      this.prisma.creatorProfileType.createMany({
        data: ids.map((creatorTypeId) => ({ creatorId: profile.id, creatorTypeId })),
      }),
    ]);
    return this.refreshAndGet(profile.id, userId);
  }

  async setCategories(userId: string, ids: string[]): Promise<CreatorMe> {
    const profile = await this.findProfile(userId);
    const found = await this.prisma.category.count({ where: { id: { in: ids }, isActive: true } });
    if (found !== ids.length) throw this.invalidField("ids", "Unknown category");
    await this.prisma.$transaction([
      this.prisma.creatorProfileCategory.deleteMany({ where: { creatorId: profile.id } }),
      this.prisma.creatorProfileCategory.createMany({
        data: ids.map((categoryId) => ({ creatorId: profile.id, categoryId })),
      }),
    ]);
    return this.refreshAndGet(profile.id, userId);
  }

  // ------------------------------------------------------------------ rates

  /** Replaces the whole rate card. */
  async setRates(userId: string, input: RatesInput): Promise<CreatorMe> {
    const profile = await this.findProfile(userId);
    await this.prisma.$transaction([
      this.prisma.creatorRate.deleteMany({ where: { creatorId: profile.id } }),
      this.prisma.creatorRate.createMany({
        data: input.rates.map((r, order) => ({
          creatorId: profile.id,
          deliverable: r.deliverable,
          customLabel: r.deliverable === "CUSTOM" ? (r.customLabel ?? null) : null,
          pricePaise: r.pricePaise,
          note: r.note ?? null,
          order,
        })),
      }),
    ]);
    return this.refreshAndGet(profile.id, userId);
  }

  // ------------------------------------------------------------------ samples

  async addSample(userId: string, input: CreateSampleInput): Promise<CreatorMe> {
    const profile = await this.findProfile(userId);
    if (input.kind === "IMAGE") await this.media.assertUsable(userId, [input.mediaId], "SAMPLE");
    await this.prisma.$transaction(async (tx) => {
      const count = await tx.creatorSample.count({ where: { creatorId: profile.id } });
      if (count >= CREATOR_LIMITS.samplesMax) {
        throw limitReached(`You can add up to ${CREATOR_LIMITS.samplesMax} samples`);
      }
      await tx.creatorSample.create({
        data:
          input.kind === "IMAGE"
            ? {
                creatorId: profile.id,
                kind: "IMAGE",
                mediaId: input.mediaId,
                title: input.title ?? null,
                order: count,
              }
            : {
                creatorId: profile.id,
                kind: "LINK",
                url: input.url,
                platform: detectPlatform(input.url),
                title: input.title ?? null,
                order: count,
              },
      });
    });
    return this.refreshAndGet(profile.id, userId);
  }

  async updateSample(userId: string, sampleId: string, title: string | null): Promise<CreatorMe> {
    const profile = await this.findProfile(userId);
    const { count } = await this.prisma.creatorSample.updateMany({
      where: { id: sampleId, creatorId: profile.id },
      data: { title },
    });
    if (!count) throw notFound("Sample");
    return this.refreshAndGet(profile.id, userId);
  }

  async deleteSample(userId: string, sampleId: string): Promise<CreatorMe> {
    const profile = await this.findProfile(userId);
    const { count } = await this.prisma.creatorSample.deleteMany({
      where: { id: sampleId, creatorId: profile.id },
    });
    if (!count) throw notFound("Sample");
    // keep order dense: 0..n-1
    const remaining = await this.prisma.creatorSample.findMany({
      where: { creatorId: profile.id },
      orderBy: { order: "asc" },
      select: { id: true },
    });
    await this.prisma.$transaction(
      remaining.map((s, order) =>
        this.prisma.creatorSample.update({ where: { id: s.id }, data: { order } }),
      ),
    );
    return this.refreshAndGet(profile.id, userId);
  }

  async reorderSamples(userId: string, ids: string[]): Promise<CreatorMe> {
    const profile = await this.findProfile(userId);
    const existing = await this.prisma.creatorSample.findMany({
      where: { creatorId: profile.id },
      select: { id: true },
    });
    const current = new Set(existing.map((s) => s.id));
    if (ids.length !== current.size || ids.some((id) => !current.has(id))) {
      throw this.invalidField("ids", "ids must list every sample exactly once");
    }
    await this.prisma.$transaction(
      ids.map((id, order) => this.prisma.creatorSample.update({ where: { id }, data: { order } })),
    );
    return this.refreshAndGet(profile.id, userId);
  }

  // ------------------------------------------------------------------ payout

  async getPayout(userId: string): Promise<PayoutView | null> {
    return (await this.getMe(userId)).payout;
  }

  async setPayout(
    userId: string,
    input: PayoutInput,
    meta: RequestMeta,
  ): Promise<PayoutView | null> {
    const profile = await this.findProfile(userId);
    const data = {
      upiId: input.upiId,
      panEncrypted: this.crypto.encrypt(input.pan),
      panLast4: input.pan.slice(-4),
      legalName: input.legalName,
      gstin: input.gstin ?? null,
    };
    await this.prisma.creatorPayoutDetails.upsert({
      where: { creatorId: profile.id },
      create: { creatorId: profile.id, ...data },
      update: data,
    });
    await this.audit.log({
      actorId: userId,
      action: "creator.payout_updated",
      entity: "CreatorProfile",
      entityId: profile.id,
      data: { panLast4: data.panLast4, hasGstin: Boolean(data.gstin) }, // never the full PAN
      ip: meta.ip,
    });
    await this.refresh(profile.id);
    return this.getPayout(userId);
  }

  // ------------------------------------------------------------------ verification

  async requestVerification(
    userId: string,
    input: VerificationRequestInput,
    meta: RequestMeta,
  ): Promise<VerificationView | null> {
    const profile = await this.findProfile(userId);
    if (profile.verificationStatus === "VERIFIED") {
      throw new AppException(
        HttpStatus.CONFLICT,
        ErrorCode.ALREADY_VERIFIED,
        "Your profile is already verified",
      );
    }
    await this.media.assertUsable(userId, input.screenshotMediaIds, "VERIFICATION");

    await this.prisma.$transaction(async (tx) => {
      const pending = await tx.verificationRequest.count({
        where: { creatorId: profile.id, status: "PENDING" },
      });
      if (pending) {
        throw new AppException(
          HttpStatus.CONFLICT,
          ErrorCode.VERIFICATION_ALREADY_PENDING,
          "A verification request is already under review",
        );
      }
      await tx.verificationRequest.create({
        data: {
          creatorId: profile.id,
          screenshotMediaIds: input.screenshotMediaIds,
          note: input.note ?? null,
        },
      });
      await tx.creatorProfile.update({
        where: { id: profile.id },
        data: { verificationStatus: "PENDING" },
      });
    });
    await this.audit.log({
      actorId: userId,
      action: "creator.verification_requested",
      entity: "CreatorProfile",
      entityId: profile.id,
      ip: meta.ip,
    });
    await this.refresh(profile.id);
    return this.getVerification(userId);
  }

  async getVerification(userId: string): Promise<VerificationView | null> {
    return (await this.getMe(userId)).verification;
  }

  // ------------------------------------------------------------------ shared helpers

  async findProfile(userId: string) {
    const profile = await this.prisma.creatorProfile.findUnique({ where: { userId } });
    if (!profile) throw notFound();
    return profile;
  }

  /**
   * Recompute denormalised fields (totalFollowers, completionPercent) and the DRAFT/ACTIVE
   * status, then drop the public cache. Call after every change to a profile.
   */
  async refresh(creatorId: string, db: Db = this.prisma): Promise<void> {
    const p = await db.creatorProfile.findUniqueOrThrow({
      where: { id: creatorId },
      select: creatorCountsSelect,
    });
    const followers = await db.creatorPlatform.aggregate({
      where: { creatorId },
      _sum: { followers: true },
    });
    const input = {
      displayName: p.displayName,
      username: p.username,
      cityId: p.cityId,
      bio: p.bio,
      avatarMediaId: p.avatarMediaId,
      platforms: p._count.platforms,
      types: p._count.types,
      categories: p._count.categories,
      rates: p._count.rates,
      samples: p._count.samples,
      hasPayout: Boolean(p.payout),
      verified: p.verificationStatus === "VERIFIED",
    };
    const { percent } = computeCompletion(input);
    const status =
      p.status === "SUSPENDED" ? "SUSPENDED" : isPublishable(input) ? "ACTIVE" : "DRAFT";
    const totalFollowers = followers._sum.followers ?? 0;

    if (
      percent !== p.completionPercent ||
      status !== p.status ||
      totalFollowers !== p.totalFollowers
    ) {
      await db.creatorProfile.update({
        where: { id: creatorId },
        data: { completionPercent: percent, status, totalFollowers },
      });
    }
    if (p.username) await this.redis.cacheDel(CacheKeys.publicCreator(p.username));
  }

  private async refreshAndGet(creatorId: string, userId: string): Promise<CreatorMe> {
    await this.refresh(creatorId);
    return this.getMe(userId);
  }

  async verificationScreenshots(p: CreatorWithRelations) {
    const ids = p.verificationRequests[0]?.screenshotMediaIds ?? [];
    return ids.length ? this.prisma.mediaFile.findMany({ where: { id: { in: ids } } }) : [];
  }

  private invalidField(path: string, message: string): AppException {
    return new AppException(HttpStatus.UNPROCESSABLE_ENTITY, ErrorCode.VALIDATION_ERROR, message, [
      { path, message, code: "invalid_value" },
    ]);
  }
}
