import { createHash } from "node:crypto";

import {
  type CreatorSearchCard,
  type CreatorSearchMeta,
  type CreatorSearchQuery,
} from "@aurevia/shared";
import { Injectable } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { CacheKeys, CacheTtl } from "../../common/cache-keys";
import { PrismaService } from "../../infra/prisma/prisma.service";
import { businessIdForUser, relatedCreatorIds } from "../../common/utils/relations";
import { RedisService } from "../../infra/redis/redis.service";
import { MediaService } from "../media/media.service";

interface SearchRow {
  id: string;
  min_rate: number | null;
  rating_avg: number | null;
  rating_count: bigint | number;
  /** Matches across all pages (window count, before LIMIT); only on search rows. */
  total_count?: bigint | number;
}

interface SearchPage {
  items: CreatorSearchCard[];
  meta: CreatorSearchMeta;
}

/** The tsvector must match the expression GIN index in 20261210080000_creator_search_indexes. */
const SEARCH_VECTOR = Prisma.sql`to_tsvector('simple',
  coalesce(cp."display_name", '') || ' ' || coalesce(cp."headline", '') || ' ' ||
  coalesce(cp."bio", '') || ' ' || coalesce(cp."username", ''))`;

function decodeCursor(cursor: string | undefined): number {
  if (!cursor) return 0;
  const n = Number.parseInt(Buffer.from(cursor, "base64url").toString("utf8"), 10);
  return Number.isFinite(n) && n >= 0 ? n : 0;
}

function encodeCursor(offset: number): string {
  return Buffer.from(String(offset), "utf8").toString("base64url");
}

/**
 * Faceted creator search for businesses. One raw query filters/sorts/pages over ids (so the
 * FTS index and rate/rating subqueries stay in SQL), then Prisma hydrates the cards. Results
 * are cached for 2 minutes per normalised query hash - fresh enough for a search page while
 * absorbing repeat queries and pagination back-tracking.
 */
@Injectable()
export class CreatorSearchService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
    private readonly media: MediaService,
  ) {}

  async search(query: CreatorSearchQuery): Promise<SearchPage> {
    const key = CacheKeys.creatorSearch(this.hash(query));
    const cached = await this.redis.cacheGet<SearchPage>(key);
    if (cached) return cached;

    const page = await this.run(query);
    await this.redis.cacheSet(key, page, CacheTtl.creatorSearch);
    return page;
  }

  /**
   * Per-viewer overlay on (possibly cached) cards: which creators this business may message.
   * Never cached, since it depends on the viewer.
   */
  async withMessagePermission(
    userId: string,
    cards: CreatorSearchCard[],
  ): Promise<CreatorSearchCard[]> {
    const businessId = await businessIdForUser(this.prisma, userId);
    if (!businessId) return cards;
    const related = await relatedCreatorIds(
      this.prisma,
      businessId,
      cards.map((c) => c.id),
    );
    return cards.map((c) => ({ ...c, canMessage: related.has(c.id) }));
  }

  /** Cards for known creator ids (shortlists, invites); same shape as search results. */
  async cardsByIds(ids: string[]): Promise<CreatorSearchCard[]> {
    if (!ids.length) return [];
    const rows = await this.prisma.$queryRaw<SearchRow[]>(Prisma.sql`
      SELECT cp."id",
        (SELECT min(r."price_paise") FROM "creator_rates" r WHERE r."creator_id" = cp."id") AS min_rate,
        (SELECT avg(cr."rating")::float FROM "contract_reviews" cr WHERE cr."creator_id" = cp."id") AS rating_avg,
        (SELECT count(*) FROM "contract_reviews" cr WHERE cr."creator_id" = cp."id") AS rating_count
      FROM "creator_profiles" cp WHERE cp."id" = ANY(${ids})
    `);
    const order = new Map(ids.map((id, i) => [id, i]));
    rows.sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0));
    return this.hydrate(rows);
  }

  private hash(query: CreatorSearchQuery): string {
    const normalised = Object.fromEntries(
      Object.entries(query)
        .filter(([, v]) => v !== undefined)
        .sort(([a], [b]) => a.localeCompare(b)),
    );
    return createHash("sha1").update(JSON.stringify(normalised)).digest("hex");
  }

  private async run(query: CreatorSearchQuery): Promise<SearchPage> {
    const offset = decodeCursor(query.cursor);
    const limit = query.limit;

    const outer: Prisma.Sql[] = [];
    if (query.priceMinPaise !== undefined)
      outer.push(Prisma.sql`t.min_rate >= ${query.priceMinPaise}`);
    if (query.priceMaxPaise !== undefined)
      outer.push(Prisma.sql`t.min_rate <= ${query.priceMaxPaise}`);

    const rows = await this.prisma.$queryRaw<SearchRow[]>(Prisma.sql`
      SELECT t.*, count(*) OVER () AS total_count FROM (
        SELECT
          cp."id",
          cp."total_followers",
          ${query.q ? Prisma.sql`ts_rank(${SEARCH_VECTOR}, websearch_to_tsquery('simple', ${query.q}))` : Prisma.sql`0`} AS rank,
          (SELECT min(r."price_paise") FROM "creator_rates" r WHERE r."creator_id" = cp."id") AS min_rate,
          (SELECT avg(cr."rating")::float FROM "contract_reviews" cr WHERE cr."creator_id" = cp."id") AS rating_avg,
          (SELECT count(*) FROM "contract_reviews" cr WHERE cr."creator_id" = cp."id") AS rating_count
        FROM "creator_profiles" cp
        JOIN "users" u ON u."id" = cp."user_id"
        WHERE ${Prisma.join(this.innerConditions(query), " AND ")}
      ) t
      ${outer.length ? Prisma.sql`WHERE ${Prisma.join(outer, " AND ")}` : Prisma.empty}
      ORDER BY ${this.orderBy(query)}
      LIMIT ${limit + 1} OFFSET ${offset}
    `);

    const hasMore = rows.length > limit;
    const pageRows = rows.slice(0, limit);
    const items = await this.hydrate(pageRows);
    // Past the last page no row carries the window count; only a hand-made cursor gets there.
    const total = rows[0]?.total_count !== undefined ? Number(rows[0].total_count) : offset;
    return {
      items,
      meta: {
        total,
        limit,
        hasMore,
        nextCursor: hasMore ? encodeCursor(offset + limit) : null,
      },
    };
  }

  private innerConditions(query: CreatorSearchQuery): Prisma.Sql[] {
    const where: Prisma.Sql[] = [
      Prisma.sql`cp."status" = 'ACTIVE'`,
      Prisma.sql`u."deleted_at" IS NULL`,
    ];
    if (query.q)
      where.push(Prisma.sql`${SEARCH_VECTOR} @@ websearch_to_tsquery('simple', ${query.q})`);
    if (query.cityId) where.push(Prisma.sql`cp."city_id" = ${query.cityId}`);
    if (query.categoryId)
      where.push(
        Prisma.sql`EXISTS (SELECT 1 FROM "creator_profile_categories" pc
          WHERE pc."creator_id" = cp."id" AND pc."category_id" = ${query.categoryId})`,
      );
    if (query.creatorTypeId)
      where.push(
        Prisma.sql`EXISTS (SELECT 1 FROM "creator_profile_types" pt
          WHERE pt."creator_id" = cp."id" AND pt."creator_type_id" = ${query.creatorTypeId})`,
      );
    if (query.platform)
      where.push(
        Prisma.sql`EXISTS (SELECT 1 FROM "creator_platforms" pl
          WHERE pl."creator_id" = cp."id" AND pl."platform" = ${query.platform}::"platform")`,
      );
    if (query.followersMin !== undefined)
      where.push(Prisma.sql`cp."total_followers" >= ${query.followersMin}`);
    if (query.followersMax !== undefined)
      where.push(Prisma.sql`cp."total_followers" <= ${query.followersMax}`);
    if (query.languages?.length)
      where.push(Prisma.sql`cp."languages" && ${query.languages}::text[]`);
    if (query.verifiedOnly) where.push(Prisma.sql`cp."verification_status" = 'VERIFIED'`);
    if (query.availability)
      where.push(Prisma.sql`cp."availability" = ${query.availability}::"availability"`);
    return where;
  }

  private orderBy(query: CreatorSearchQuery): Prisma.Sql {
    switch (query.sort) {
      case "followers":
        return Prisma.sql`t."total_followers" DESC, t."id"`;
      case "price_low":
        return Prisma.sql`t.min_rate ASC NULLS LAST, t."id"`;
      case "price_high":
        return Prisma.sql`t.min_rate DESC NULLS LAST, t."id"`;
      case "rating":
        return Prisma.sql`t.rating_avg DESC NULLS LAST, t.rating_count DESC, t."id"`;
      case "relevant":
        return query.q
          ? Prisma.sql`t.rank DESC, t."total_followers" DESC, t."id"`
          : Prisma.sql`t."total_followers" DESC, t."id"`;
    }
  }

  private async hydrate(rows: SearchRow[]): Promise<CreatorSearchCard[]> {
    if (!rows.length) return [];
    const byId = new Map(rows.map((r) => [r.id, r]));
    const profiles = await this.prisma.creatorProfile.findMany({
      where: { id: { in: rows.map((r) => r.id) } },
      include: {
        avatar: true,
        city: true,
        platforms: { orderBy: [{ isPrimary: "desc" }, { followers: "desc" }], take: 1 },
        categories: { include: { category: true }, take: 2 },
      },
    });
    const ordered = rows
      .map((r) => profiles.find((p) => p.id === r.id))
      .filter((p): p is NonNullable<typeof p> => Boolean(p));
    return ordered.map((p) => {
      const row = byId.get(p.id);
      const count = Number(row?.rating_count ?? 0);
      return {
        id: p.id,
        username: p.username,
        displayName: p.displayName,
        avatarUrl: this.media.publicUrl(p.avatar),
        headline: p.headline,
        city: p.city ? { name: p.city.name, state: p.city.state } : null,
        niches: p.categories.map((c) => c.category.name),
        totalFollowers: p.totalFollowers,
        primaryPlatform: p.platforms[0]?.platform ?? null,
        startingPricePaise: row?.min_rate ?? null,
        rating: count > 0 ? { average: Math.round((row?.rating_avg ?? 0) * 10) / 10, count } : null,
        isVerified: p.verificationStatus === "VERIFIED",
        availability: p.availability,
      };
    });
  }
}
