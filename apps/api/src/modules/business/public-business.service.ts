import {
  BUSINESS_ACCOUNT_TYPES,
  type BusinessAccountType,
  ErrorCode,
  parseBusinessVisibility,
  type PublicBusinessPerson,
  type PublicBusinessProfile,
  type PublicViewerState,
  TEAM_SIZE_LABELS,
} from "@aurevia/shared";
import { HttpStatus, Injectable } from "@nestjs/common";
import { CacheKeys, CacheTtl } from "../../common/cache-keys";
import { AppException } from "../../common/exceptions/app.exception";
import { relatedCreatorIds } from "../../common/utils/relations";
import { PrismaService } from "../../infra/prisma/prisma.service";
import { RedisService } from "../../infra/redis/redis.service";
import { MediaService } from "../media/media.service";

const ANONYMOUS: PublicViewerState = {
  isSelf: false,
  role: "anonymous",
  connectionStatus: "none",
  canMessage: false,
};

const ACCOUNT_TYPE_LABELS: Record<BusinessAccountType, string> = {
  BUSINESS: "Business",
  AGENCY: "Agency",
};

const notFound = () =>
  new AppException(HttpStatus.NOT_FOUND, ErrorCode.PROFILE_NOT_FOUND, "Business not found");

@Injectable()
export class PublicBusinessService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
    private readonly media: MediaService,
  ) {}

  /**
   * Only ACTIVE, non-deleted businesses with a slug. Cached 10 min; profile writes bust it.
   * The viewer state is layered per request, outside the cache. Views are counted on every
   * request except the owner's own.
   */
  async getProfile(rawSlug: string, viewerUserId?: string): Promise<PublicBusinessProfile> {
    const slug = rawSlug.trim().toLowerCase();
    type Cached = Omit<PublicBusinessProfile, "viewer"> & { userId: string };
    let cached = await this.redis.cacheGet<Cached>(CacheKeys.publicBusiness(slug));

    if (!cached) {
      cached = await this.build(slug);
      await this.redis.cacheSet(CacheKeys.publicBusiness(slug), cached, CacheTtl.publicBusiness);
    }

    const { userId: ownerUserId, ...body } = cached;
    if (viewerUserId !== ownerUserId) {
      // A failed view count must never fail the page.
      await this.prisma.businessProfile
        .update({ where: { id: body.id }, data: { profileViews: { increment: 1 } } })
        .catch(() => undefined);
    }
    return { ...body, viewer: await this.viewerState(ownerUserId, body.id, viewerUserId) };
  }

  /**
   * Just the viewer state for a live business page (no view counted). The page is
   * server-rendered anonymously, so signed-in visitors hydrate their buttons from this.
   */
  async viewerFor(rawSlug: string, viewerUserId?: string): Promise<PublicViewerState> {
    const profile = await this.prisma.businessProfile.findFirst({
      where: {
        slug: rawSlug.trim().toLowerCase(),
        status: "ACTIVE",
        deletedAt: null,
        user: { deletedAt: null, status: "ACTIVE" },
      },
      select: { id: true, userId: true },
    });
    if (!profile) throw notFound();
    return this.viewerState(profile.userId, profile.id, viewerUserId);
  }

  /** Drop the cached public page; call after any profile-visible write. */
  async bust(slug: string | null): Promise<void> {
    if (slug) await this.redis.cacheDel(CacheKeys.publicBusiness(slug.toLowerCase()));
  }

  private async build(slug: string) {
    const profile = await this.prisma.businessProfile.findFirst({
      where: {
        slug,
        status: "ACTIVE",
        deletedAt: null,
        user: { deletedAt: null, status: "ACTIVE" },
      },
      include: {
        logo: true,
        cover: true,
        city: { select: { name: true, state: true } },
        categoryRef: { select: { name: true } },
      },
    });
    if (!profile) throw notFound();
    // Hidden sections come back empty (take: 0), so they cannot leak through the cached payload.
    const sections = parseBusinessVisibility(profile.publicVisibility);

    const [jobsPosted, hired, openJobs, collaborations, reviews, connections, preview] =
      await Promise.all([
        this.prisma.job.count({
          where: { businessId: profile.id, status: { notIn: ["DRAFT", "CANCELLED"] } },
        }),
        this.prisma.contract.groupBy({ by: ["creatorId"], where: { businessId: profile.id } }),
        this.prisma.job.findMany({
          where: { businessId: profile.id, status: "OPEN", applyBy: { gt: new Date() } },
          include: { city: { select: { name: true } } },
          orderBy: { createdAt: "desc" },
          take: sections.openJobs ? 5 : 0,
        }),
        this.prisma.contract.findMany({
          where: {
            businessId: profile.id,
            status: { in: ["APPROVED", "PAYOUT_PENDING", "PAID_OUT"] },
            creator: { status: "ACTIVE", user: { deletedAt: null } },
          },
          include: {
            creator: { select: { displayName: true, username: true, avatar: true } },
            job: { select: { title: true } },
            offer: { select: { title: true } },
          },
          orderBy: { updatedAt: "desc" },
          take: sections.collaborations ? 6 : 0,
        }),
        this.prisma.businessReview.findMany({
          where: { businessId: profile.id },
          include: {
            creator: { select: { displayName: true, username: true, avatar: true } },
          },
          orderBy: { createdAt: "desc" },
          take: 5,
        }),
        sections.connections
          ? this.prisma.connection.count({
              where: {
                status: "ACCEPTED",
                OR: [{ requesterId: profile.userId }, { addresseeId: profile.userId }],
              },
            })
          : Promise.resolve(0),
        this.prisma.connection.findMany({
          where: {
            status: "ACCEPTED",
            OR: [{ requesterId: profile.userId }, { addresseeId: profile.userId }],
          },
          orderBy: { respondedAt: "desc" },
          take: sections.connections ? 8 : 0,
          include: {
            requester: { include: { creatorProfile: { include: { avatar: true } } } },
            addressee: { include: { creatorProfile: { include: { avatar: true } } } },
          },
        }),
      ]);

    const person = (c: {
      displayName: string | null;
      username: string | null;
      avatar: Parameters<MediaService["publicUrl"]>[0];
    }): PublicBusinessPerson => ({
      name: c.displayName ?? c.username ?? "Creator",
      username: c.username,
      avatarUrl: this.media.publicUrl(c.avatar),
    });

    // Allow-list serializer: nothing private (street address, billing, GSTIN,
    // phone, invoice email, onboarding/internal state) ever enters the payload.
    return {
      id: profile.id,
      userId: profile.userId,
      slug,
      businessName: profile.businessName ?? "Business",
      accountType: profile.accountType,
      accountTypeLabel:
        ACCOUNT_TYPE_LABELS[profile.accountType] ?? ACCOUNT_TYPE_LABELS[BUSINESS_ACCOUNT_TYPES[0]],
      logoUrl: this.media.publicUrl(profile.logo),
      coverUrl: this.media.publicUrl(profile.cover),
      tagline: profile.tagline,
      about: profile.about,
      category: profile.categoryRef?.name ?? null,
      city: profile.city,
      website: profile.website,
      socials: (profile.socials ?? {}) as Record<string, string>,
      foundedYear: profile.foundedYear,
      teamSize: profile.teamSize,
      teamSizeLabel: profile.teamSize ? TEAM_SIZE_LABELS[profile.teamSize] : null,
      languages: profile.languages,
      isVerified: profile.verificationStatus === "VERIFIED",
      stats: {
        // Hidden counts read as 0; `sections.stats` tells the page to leave them out.
        jobsPosted: sections.stats ? jobsPosted : 0,
        creatorsHired: sections.stats ? hired.length : 0,
        rating:
          profile.ratingCount > 0
            ? { average: Math.round(profile.ratingAvg * 10) / 10, count: profile.ratingCount }
            : null,
      },
      openJobs: openJobs.map((j) => ({
        id: j.id,
        title: j.title,
        budgetMinPaise: j.budgetMinPaise,
        budgetMaxPaise: j.budgetMaxPaise,
        deliverables: j.deliverables,
        applyBy: j.applyBy.toISOString(),
        cityName: j.city?.name ?? null,
      })),
      collaborations: collaborations.map((c) => ({
        creator: person(c.creator),
        title: c.job?.title ?? c.offer?.title ?? "Direct offer",
        completedAt: c.updatedAt.toISOString(),
      })),
      reviews: reviews.map((r) => ({
        rating: r.rating,
        text: r.text,
        createdAt: r.createdAt.toISOString(),
        creator: person(r.creator),
      })),
      sections,
      connections,
      connectionsPreview: preview.map((c) => {
        const other = c.requesterId === profile.userId ? c.addressee : c.requester;
        const creator = other.creatorProfile;
        return {
          name: creator?.displayName ?? creator?.username ?? "Member",
          username: creator?.username ?? null,
          avatarUrl: this.media.publicUrl(creator?.avatar ?? null),
        };
      }),
    };
  }

  /** Per-viewer, never cached. */
  private async viewerState(
    ownerUserId: string,
    businessId: string,
    viewerUserId?: string,
  ): Promise<PublicViewerState> {
    if (!viewerUserId) return ANONYMOUS;
    if (viewerUserId === ownerUserId) {
      return { isSelf: true, role: "business", connectionStatus: "none", canMessage: false };
    }
    const [viewer, connection] = await Promise.all([
      this.prisma.user.findUnique({
        where: { id: viewerUserId },
        select: { activeRole: true, creatorProfile: { select: { id: true } } },
      }),
      this.prisma.connection.findFirst({
        where: {
          OR: [
            { requesterId: viewerUserId, addresseeId: ownerUserId },
            { requesterId: ownerUserId, addresseeId: viewerUserId },
          ],
        },
        select: { status: true },
      }),
    ]);
    const role: PublicViewerState["role"] =
      viewer?.activeRole === "BUSINESS"
        ? "business"
        : viewer?.activeRole === "ADMIN"
          ? "admin"
          : "creator";
    const connectionStatus: PublicViewerState["connectionStatus"] =
      connection?.status === "ACCEPTED"
        ? "accepted"
        : connection?.status === "PENDING"
          ? "pending"
          : connection?.status === "BLOCKED"
            ? "blocked"
            : "none";
    // Same rule as the chat itself: a creator with an application, invite, offer, contract or
    // accepted connection with this business may message it; blocked never can.
    const creatorId = role === "creator" ? viewer?.creatorProfile?.id : undefined;
    const canMessage =
      connectionStatus !== "blocked" &&
      creatorId !== undefined &&
      (await relatedCreatorIds(this.prisma, businessId, [creatorId])).has(creatorId);
    return { isSelf: false, role, connectionStatus, canMessage };
  }
}
