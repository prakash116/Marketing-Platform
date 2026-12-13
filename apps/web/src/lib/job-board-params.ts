import {
  Deliverable,
  POSTED_WITHIN,
  PUBLIC_JOB_SORTS,
  type PostedWithin,
  type PublicJobSort,
} from "@aurevia/shared";

/**
 * Jobs-board filters <-> URL. The URL is the source of truth so a search can be shared,
 * bookmarked and server-rendered. URL budgets are whole rupees (readable); the API takes paise.
 */
export interface JobBoardFilters {
  q?: string;
  cityId?: string;
  /** Only jobs with no city (work from anywhere). Wins over `cityId`. */
  remote: boolean;
  categoryId?: string;
  creatorTypeId?: string;
  deliverable?: Deliverable;
  /** Rupees. */
  budgetMin?: number;
  /** Rupees. */
  budgetMax?: number;
  postedWithin?: PostedWithin;
  sort: PublicJobSort;
}

export const DEFAULT_JOB_SORT: PublicJobSort = "newest";
export const JOB_BOARD_PAGE_SIZE = 12;
const Q_MAX = 100;

const ID_RE = /^[a-z0-9]{8,40}$/i;

type ParamSource = URLSearchParams | Record<string, string | string[] | undefined>;

function read(source: ParamSource, key: string): string | null {
  if (source instanceof URLSearchParams) return source.get(key);
  const value = source[key];
  return typeof value === "string" ? value : null;
}

function id(value: string | null): string | undefined {
  return value && ID_RE.test(value) ? value : undefined;
}

function rupees(value: string | null): number | undefined {
  if (!value || !/^\d{1,9}$/.test(value)) return undefined;
  return Number(value);
}

function oneOf<T extends string>(value: string | null, allowed: readonly T[]): T | undefined {
  return value && (allowed as readonly string[]).includes(value) ? (value as T) : undefined;
}

/** Accepts `URLSearchParams` (client) or Next's `searchParams` record (server). */
export function parseJobBoardParams(source: ParamSource): JobBoardFilters {
  const q = read(source, "q")?.trim().slice(0, Q_MAX);
  const remote = read(source, "remote") === "1";
  return {
    q: q || undefined,
    cityId: remote ? undefined : id(read(source, "cityId")),
    remote,
    categoryId: id(read(source, "categoryId")),
    creatorTypeId: id(read(source, "creatorTypeId")),
    deliverable: oneOf(read(source, "deliverable"), Object.values(Deliverable)),
    budgetMin: rupees(read(source, "budgetMin")),
    budgetMax: rupees(read(source, "budgetMax")),
    postedWithin: oneOf(read(source, "posted"), POSTED_WITHIN),
    sort: oneOf(read(source, "sort"), PUBLIC_JOB_SORTS) ?? DEFAULT_JOB_SORT,
  };
}

/** Only set values go into the URL, in a stable order; the default sort is left out. */
export function toJobBoardParams(filters: JobBoardFilters): URLSearchParams {
  const out = new URLSearchParams();
  const put = (key: string, value: string | number | undefined) => {
    if (value !== undefined && value !== "") out.set(key, String(value));
  };
  put("q", filters.q);
  if (filters.remote) out.set("remote", "1");
  else put("cityId", filters.cityId);
  put("categoryId", filters.categoryId);
  put("creatorTypeId", filters.creatorTypeId);
  put("deliverable", filters.deliverable);
  put("budgetMin", filters.budgetMin);
  put("budgetMax", filters.budgetMax);
  put("posted", filters.postedWithin);
  if (filters.sort !== DEFAULT_JOB_SORT) out.set("sort", filters.sort);
  return out;
}

/** The GET /public/jobs query string (without the cursor). */
export function toJobBoardApiQuery(filters: JobBoardFilters, cursor?: string | null): string {
  const out = new URLSearchParams({ limit: String(JOB_BOARD_PAGE_SIZE), sort: filters.sort });
  const put = (key: string, value: string | number | undefined) => {
    if (value !== undefined && value !== "") out.set(key, String(value));
  };
  put("q", filters.q);
  if (filters.remote) out.set("remote", "true");
  else put("cityId", filters.cityId);
  put("categoryId", filters.categoryId);
  put("creatorTypeId", filters.creatorTypeId);
  put("deliverable", filters.deliverable);
  put("budgetMin", filters.budgetMin !== undefined ? filters.budgetMin * 100 : undefined);
  put("budgetMax", filters.budgetMax !== undefined ? filters.budgetMax * 100 : undefined);
  put("postedWithin", filters.postedWithin);
  if (cursor) out.set("cursor", cursor);
  return out.toString();
}

/** How many filters (not search or sort) are active: the badge on the mobile Filters button. */
export function activeJobFilterCount(filters: JobBoardFilters): number {
  return [
    filters.remote || filters.cityId,
    filters.categoryId,
    filters.creatorTypeId,
    filters.deliverable,
    filters.budgetMin !== undefined || filters.budgetMax !== undefined,
    filters.postedWithin,
  ].filter(Boolean).length;
}
