import {
  type CursorMeta,
  type CursorQuery,
  type PageMeta,
  type PageQuery,
  type PaginationMeta,
} from "@aurevia/shared";

/**
 * Return this from a controller to get `{ success: true, data: items, meta }`
 * instead of wrapping the whole object in `data`.
 */
export class Paginated<T, M extends PaginationMeta = PaginationMeta> {
  constructor(
    public readonly items: T[],
    public readonly meta: M,
  ) {}
}

// ---------- page / limit ----------

export function toPrismaPage({ page, limit }: PageQuery): { skip: number; take: number } {
  return { skip: (page - 1) * limit, take: limit };
}

export function buildPageMeta(total: number, { page, limit }: PageQuery): PageMeta {
  return { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) };
}

export function paginatePage<T>(
  items: T[],
  total: number,
  query: PageQuery,
): Paginated<T, PageMeta> {
  return new Paginated(items, buildPageMeta(total, query));
}

// ---------- cursor ----------

/** Fetch one extra row to know whether there is a next page. Assumes a unique `id` cursor. */
export function toPrismaCursor({ cursor, limit }: CursorQuery): {
  take: number;
  skip?: number;
  cursor?: { id: string };
} {
  return cursor ? { take: limit + 1, skip: 1, cursor: { id: cursor } } : { take: limit + 1 };
}

export function paginateCursor<T extends { id: string }>(
  rows: T[],
  { limit }: CursorQuery,
): Paginated<T, CursorMeta> {
  const hasMore = rows.length > limit;
  const items = hasMore ? rows.slice(0, limit) : rows;
  const last = items.at(-1);
  return new Paginated(items, { limit, hasMore, nextCursor: hasMore && last ? last.id : null });
}
