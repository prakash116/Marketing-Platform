import {
  DELIVERABLES,
  ErrorCode,
  LANGUAGES,
  type LookupsResponse,
  PLATFORMS,
  type PublicCreatorProfile,
} from "@aurevia/shared";
import { HttpStatus, Injectable } from "@nestjs/common";
import { CacheKeys, CacheTtl } from "../../common/cache-keys";
import { AppException } from "../../common/exceptions/app.exception";
import { PrismaService } from "../../infra/prisma/prisma.service";
import { RedisService } from "../../infra/redis/redis.service";
import { creatorInclude } from "./creator.include";
import { CreatorSerializer } from "./creator.serializer";
import { normalizeUsername } from "./username";

@Injectable()
export class PublicCreatorsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
    private readonly serializer: CreatorSerializer,
  ) {}

  /** Only ACTIVE creators. Cached 10 min; every profile change clears the cache. */
  async getProfile(rawUsername: string): Promise<PublicCreatorProfile> {
    const username = normalizeUsername(rawUsername);
    const cached = await this.redis.cacheGet<PublicCreatorProfile>(
      CacheKeys.publicCreator(username),
    );
    if (cached) return cached;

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
