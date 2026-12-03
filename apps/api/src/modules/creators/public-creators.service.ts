import {
  DELIVERABLES,
  ErrorCode,
  LANGUAGES,
  type LookupsResponse,
  PLATFORMS,
  type PublicCreatorListItem,
  type PublicCreatorListQuery,
  type PublicCreatorProfile,
} from "@aurevia/shared";
import { HttpStatus, Injectable } from "@nestjs/common";
import { type Prisma } from "@prisma/client";
import { CacheKeys, CacheTtl } from "../../common/cache-keys";
import { AppException } from "../../common/exceptions/app.exception";
import { type RequestMeta } from "../../common/utils/request-meta";
import { type Paginated, paginatePage, toPrismaPage } from "../../common/utils/pagination";
import { PrismaService } from "../../infra/prisma/prisma.service";
import { RedisService } from "../../infra/redis/redis.service";
import { ProfileViewsService } from "../profile-views/profile-views.service";
import { creatorInclude } from "./creator.include";
import { CreatorSerializer } from "./creator.serializer";
import { normalizeUsername } from "./username";

@Injectable()
export class PublicCreatorsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
    private readonly serializer: CreatorSerializer,
    private readonly profileViews: ProfileViewsService,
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
    const cached = await this.redis.cacheGet<PublicCreatorProfile>(
      CacheKeys.publicCreator(username),
    );
    if (cached) {
      // The cached payload has no id (it is the public, allow-listed shape), so recording the
      // view on a cache hit needs this one small lookup — cheaper than denormalising an id
      // into every cached profile just for this.
      const creator = await this.prisma.creatorProfile.findFirst({
        where: { username },
        select: { id: true },
      });
      if (creator) await this.profileViews.record(creator.id, meta, viewerUserId);
      return cached;
    }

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
    const view = this.serializer.toPublic(profile);
    await this.redis.cacheSet(CacheKeys.publicCreator(username), view, CacheTtl.publicCreator);
    await this.profileViews.record(profile.id, meta, viewerUserId);
    return view;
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
