import {
  DELIVERABLES,
  ErrorCode,
  LANGUAGES,
  type CreatorSearchCard,
  type LookupsResponse,
  PLATFORMS,
  type PublicCreatorListItem,
  type PublicCreatorListQuery,
  type PublicCreatorProfile,
  type PublicViewerState,
} from "@aurevia/shared";
import { HttpStatus, Injectable } from "@nestjs/common";
import { type Prisma } from "@prisma/client";
import { CacheKeys, CacheTtl } from "../../common/cache-keys";
import { AppException } from "../../common/exceptions/app.exception";
import { type RequestMeta } from "../../common/utils/request-meta";
import { type Paginated, paginatePage, toPrismaPage } from "../../common/utils/pagination";
import { PrismaService } from "../../infra/prisma/prisma.service";
import {
  businessIdForUser,
  publicBusinessSlug,
  relatedCreatorIds,
} from "../../common/utils/relations";
import { RedisService } from "../../infra/redis/redis.service";
import { ProfileViewsService } from "../profile-views/profile-views.service";
import { type PublicPortfolioExtras, creatorInclude } from "./creator.include";
import { MediaService } from "../media/media.service";
import { CreatorSerializer } from "./creator.serializer";
import { normalizeUsername } from "./username";

const ANONYMOUS: PublicViewerState = {
  isSelf: false,
  role: "anonymous",
  connectionStatus: "none",
  canMessage: false,
};

@Injectable()
export class PublicCreatorsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
    private readonly serializer: CreatorSerializer,
    private readonly profileViews: ProfileViewsService,
    private readonly media: MediaService,
  ) {}

  async list(query: PublicCreatorListQuery): Promise<Paginated<PublicCreatorListItem>> {
    const q = query.q?.trim();
    const city = query.city?.trim();
    const where: Prisma.CreatorProfileWhereInput = {
      status: "ACTIVE",
      username: { not: null },
      user: { deletedAt: null, status: "ACTIVE" },
      ...(city && { city: { name: { equals: city, mode: "insensitive" } } }),
      ...(q && {
        OR: [
          { displayName: { contains: q, mode: "insensitive" } },
          { username: { contains: q.toLowerCase() } },
          { bio: { contains: q, mode: "insensitive" } },
          { city: { name: { contains: q, mode: "insensitive" } } },
          { types: { some: { creatorType: { name: { contains: q, mode: "insensitive" } } } } },
          { categories: { some: { category: { name: { contains: q, mode: "insensitive" } } } } },
        ],
      }),
    };
    const [total, rows] = await this.prisma.$transaction([
      this.prisma.creatorProfile.count({ where }),
      this.prisma.creatorProfile.findMany({
        where,
        include: {
          avatar: true,
          cover: true,
          city: true,
          types: { include: { creatorType: true } },
          categories: { include: { category: true } },
          platforms: { select: { platform: true } },
          rates: { select: { pricePaise: true } },
        },
        orderBy:
          query.sort === "newest"
            ? [{ createdAt: "desc" }, { id: "asc" }]
            : [{ totalFollowers: "desc" }, { id: "asc" }],
        ...toPrismaPage(query),
      }),
    ]);
    return paginatePage(
      rows.map((row) => ({
        username: row.username!,
        displayName: row.displayName ?? row.username!,
        bio: row.bio,
        avatarUrl: this.serializer.mediaRef(row.avatar)?.url ?? null,
        coverUrl: this.serializer.mediaRef(row.cover)?.url ?? null,
        city: row.city?.name ?? null,
        types: row.types.map((type) => type.creatorType.name),
        categories: row.categories.map((category) => category.category.name),
        totalFollowers: row.totalFollowers,
        platforms: [...new Set(row.platforms.map((platform) => platform.platform))],
        startingPricePaise: row.rates.length
          ? Math.min(...row.rates.map((rate) => rate.pricePaise))
          : null,
        isVerified: row.verificationStatus === "VERIFIED",
      })),
      total,
      query,
    );
  }

  /**
   * Landing page row: ACTIVE creators who have a photo and a rate card, verified first, then
   * best rated and widest reach. Same card as creator search. Cached 5 min (TTL only).
   */
  async featured(limit: number): Promise<CreatorSearchCard[]> {
    return this.redis.cacheWrap(
      CacheKeys.featuredCreators(limit),
      CacheTtl.featuredCreators,
      async () => {
        const rows = await this.prisma.creatorProfile.findMany({
          where: {
            status: "ACTIVE",
            username: { not: null },
            user: { deletedAt: null, status: "ACTIVE" },
            avatar: { status: "READY", isPrivate: false },
            rates: { some: {} },
          },
          include: {
            avatar: true,
            city: true,
            platforms: { orderBy: [{ isPrimary: "desc" }, { followers: "desc" }], take: 1 },
            categories: { include: { category: true }, take: 2 },
            rates: { select: { pricePaise: true } },
          },
          orderBy: [
            { ratingAvg: "desc" },
            { ratingCount: "desc" },
            { totalFollowers: "desc" },
            { id: "asc" },
          ],
          // Enum order is not "verified first": pull a few extra and sort in memory.
          take: limit * 4,
        });
        const verifiedFirst = [...rows].sort(
          (a, b) =>
            Number(b.verificationStatus === "VERIFIED") -
            Number(a.verificationStatus === "VERIFIED"),
        );
        return verifiedFirst.slice(0, limit).map((p) => ({
          id: p.id,
          username: p.username,
          displayName: p.displayName,
          avatarUrl: this.media.publicUrl(p.avatar),
          headline: p.headline,
          city: p.city ? { name: p.city.name, state: p.city.state } : null,
          niches: p.categories.map((c) => c.category.name),
          totalFollowers: p.totalFollowers,
          primaryPlatform: p.platforms[0]?.platform ?? null,
          startingPricePaise: p.rates.length
            ? Math.min(...p.rates.map((rate) => rate.pricePaise))
            : null,
          rating:
            p.ratingCount > 0
              ? { average: Math.round(p.ratingAvg * 10) / 10, count: p.ratingCount }
              : null,
          isVerified: p.verificationStatus === "VERIFIED",
          availability: p.availability,
        }));
      },
    );
  }

  /**
   * Only ACTIVE creators. Cached 10 min; every profile change clears the cache.
   *
   * The view is recorded even on a cache hit (the whole point of counting views is traffic,
   * which happens on every request, not only when the DB is actually queried), but never for
   * the creator looking at their own page, and never twice for the same viewer on the same day.
   */
  async getProfile(
    rawUsername: string,
    meta: RequestMeta,
    viewerUserId?: string,
  ): Promise<PublicCreatorProfile> {
    const username = normalizeUsername(rawUsername);
    type Cached = Omit<PublicCreatorProfile, "viewer"> & { creatorId: string; userId: string };
    let cached = await this.redis.cacheGet<Cached>(CacheKeys.publicCreator(username));
    // A payload cached by an older build has no creatorId: treat it as a miss rather than
    // failing the view record (and the whole request) until the TTL runs out.
    if (cached && !cached.creatorId) cached = null;

    if (!cached) {
      const profile = await this.prisma.creatorProfile.findFirst({
        where: { username, status: "ACTIVE", user: { deletedAt: null, status: "ACTIVE" } },
        include: creatorInclude,
      });
      if (!profile) {
        throw new AppException(
          HttpStatus.NOT_FOUND,
          ErrorCode.PROFILE_NOT_FOUND,
          "Creator not found",
        );
      }
      const extras = await this.portfolioExtras(profile.id, profile.userId);
      // The viewer is injected per request below; cache a neutral anonymous view.
      const { viewer: _viewer, ...body } = this.serializer.toPublic(profile, extras, ANONYMOUS);
      cached = { ...body, creatorId: profile.id, userId: profile.userId };
      await this.redis.cacheSet(CacheKeys.publicCreator(username), cached, CacheTtl.publicCreator);
    }

    await this.profileViews.record(cached.creatorId, meta, viewerUserId);
    const { creatorId, userId: ownerUserId, ...body } = cached;
    return { ...body, viewer: await this.viewerState(ownerUserId, creatorId, viewerUserId) };
  }

  /**
   * Just the viewer state for a public portfolio (no view recorded). The page is
   * server-rendered anonymously, so signed-in visitors hydrate their buttons from this.
   */
  async viewerFor(rawUsername: string, viewerUserId?: string): Promise<PublicViewerState> {
    const profile = await this.prisma.creatorProfile.findFirst({
      where: {
        username: normalizeUsername(rawUsername),
        status: "ACTIVE",
        user: { deletedAt: null, status: "ACTIVE" },
      },
      select: { id: true, userId: true },
    });
    if (!profile) {
      throw new AppException(
        HttpStatus.NOT_FOUND,
        ErrorCode.PROFILE_NOT_FOUND,
        "Creator not found",
      );
    }
    return this.viewerState(profile.userId, profile.id, viewerUserId);
  }

  /** Reviews, stats and connection counts: everything `creatorInclude` does not carry. */
  private async portfolioExtras(creatorId: string, userId: string): Promise<PublicPortfolioExtras> {
    const [reviews, rating, completed, connections, preview, linked] = await Promise.all([
      this.prisma.contractReview.findMany({
        where: { creatorId },
        include: {
          business: {
            select: { businessName: true, logo: true, slug: true, status: true, deletedAt: true },
          },
          contract: { select: { job: { select: { title: true } } } },
        },
        orderBy: { createdAt: "desc" },
        take: 5,
      }),
      this.prisma.contractReview.aggregate({
        where: { creatorId },
        _avg: { rating: true },
        _count: { _all: true },
      }),
      this.prisma.contract.groupBy({
        by: ["businessId"],
        where: { creatorId, status: { in: ["APPROVED", "PAYOUT_PENDING", "PAID_OUT"] } },
        _count: { _all: true },
      }),
      this.prisma.connection.count({
        where: { status: "ACCEPTED", OR: [{ requesterId: userId }, { addresseeId: userId }] },
      }),
      this.prisma.connection.findMany({
        where: { status: "ACCEPTED", OR: [{ requesterId: userId }, { addresseeId: userId }] },
        orderBy: { respondedAt: "desc" },
        take: 8,
        include: {
          requester: {
            include: {
              creatorProfile: { include: { avatar: true } },
              businessProfile: { include: { logo: true } },
            },
          },
          addressee: {
            include: {
              creatorProfile: { include: { avatar: true } },
              businessProfile: { include: { logo: true } },
            },
          },
        },
      }),
      this.prisma.creatorSample.findMany({
        where: { creatorId, contractId: { not: null } },
        select: {
          contractId: true,
          contract: { select: { business: { select: { businessName: true } } } },
        },
      }),
    ]);

    const clientNames = new Map<string, string>();
    for (const row of linked) {
      if (row.contractId && row.contract?.business.businessName) {
        clientNames.set(row.contractId, row.contract.business.businessName);
      }
    }

    return {
      reviews,
      ratingAverage: rating._avg.rating === null ? null : Math.round(rating._avg.rating * 10) / 10,
      ratingCount: rating._count._all,
      projectsCompleted: completed.reduce((sum, c) => sum + c._count._all, 0),
      clients: completed.length,
      connections,
      connectionsPreview: preview.map((c) => {
        const other = c.requesterId === userId ? c.addressee : c.requester;
        const creator = other.creatorProfile;
        if (creator?.username) {
          return {
            name: creator.displayName ?? creator.username,
            avatarUrl: this.media.publicUrl(creator.avatar),
            username: creator.username,
            businessSlug: null,
          };
        }
        return {
          name: other.businessProfile?.businessName ?? other.name ?? "Member",
          avatarUrl: this.media.publicUrl(other.businessProfile?.logo),
          username: null,
          businessSlug: publicBusinessSlug(other.businessProfile),
        };
      }),
      clientNames,
    };
  }

  /** How the viewer relates to the creator. Never cached: it differs per viewer. */
  private async viewerState(
    ownerUserId: string,
    creatorId: string,
    viewerUserId?: string,
  ): Promise<PublicViewerState> {
    if (!viewerUserId) return ANONYMOUS;
    if (viewerUserId === ownerUserId) {
      return { isSelf: true, role: "creator", connectionStatus: "none", canMessage: false };
    }
    const [viewer, connection] = await Promise.all([
      this.prisma.user.findUnique({ where: { id: viewerUserId }, select: { activeRole: true } }),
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
    // A business can message once there is any relation the chat module accepts (application,
    // invite, offer, contract, accepted connection); creator-to-creator chat does not exist.
    let canMessage = false;
    if (role === "business" && connectionStatus !== "blocked") {
      const businessId = await businessIdForUser(this.prisma, viewerUserId);
      canMessage = businessId
        ? (await relatedCreatorIds(this.prisma, businessId, [creatorId])).has(creatorId)
        : false;
    }
    return { isSelf: false, role, connectionStatus, canMessage };
  }

  /** Everything the onboarding forms need. Cached 1 h. */
  lookups(): Promise<LookupsResponse> {
    return this.redis.cacheWrap(CacheKeys.lookups(), CacheTtl.lookups, async () => {
      const [creatorTypes, categories, cities] = await Promise.all([
        this.prisma.creatorType.findMany({
          where: { isActive: true },
          orderBy: { sortOrder: "asc" },
          select: { id: true, slug: true, name: true },
        }),
        this.prisma.category.findMany({
          where: { isActive: true },
          orderBy: { sortOrder: "asc" },
          select: { id: true, slug: true, name: true },
        }),
        this.prisma.city.findMany({
          where: { isActive: true },
          orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
          select: { id: true, slug: true, name: true, state: true },
        }),
      ]);
      return {
        creatorTypes,
        categories,
        cities,
        languages: LANGUAGES.map((l) => ({ code: l.code, label: l.label })),
        platforms: PLATFORMS.map((p) => ({ value: p.value, label: p.label })),
        deliverables: DELIVERABLES,
      };
    });
  }
}
