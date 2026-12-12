import { z } from "zod";

import { type CursorMeta } from "./api";
import { Availability, Platform } from "./creator";
import { cuidSchema } from "./schemas";

function values<T extends Record<string, string>>(obj: T): [T[keyof T], ...T[keyof T][]] {
  return Object.values(obj) as [T[keyof T], ...T[keyof T][]];
}

export const CREATOR_SEARCH_LIMITS = { limitMax: 50, limitDefault: 20, qMax: 80 } as const;

export const CREATOR_SEARCH_SORTS = [
  "relevant",
  "followers",
  "price_low",
  "price_high",
  "rating",
] as const;
export type CreatorSearchSort = (typeof CREATOR_SEARCH_SORTS)[number];

const positiveInt = z.coerce.number().int().min(0);

/** GET /creators/search (role BUSINESS). Unknown fields stripped; all filters optional. */
export const creatorSearchQuerySchema = z.object({
  q: z.string().trim().max(CREATOR_SEARCH_LIMITS.qMax).optional(),
  cityId: cuidSchema.optional(),
  categoryId: cuidSchema.optional(),
  creatorTypeId: cuidSchema.optional(),
  platform: z.enum(values(Platform)).optional(),
  followersMin: positiveInt.optional(),
  followersMax: positiveInt.optional(),
  /** Bounds on the creator's lowest rate, in paise. */
  priceMinPaise: positiveInt.optional(),
  priceMaxPaise: positiveInt.optional(),
  /** Comma-separated ISO 639 codes. */
  languages: z
    .string()
    .trim()
    .transform((s) =>
      s
        .split(",")
        .map((l) => l.trim().toLowerCase())
        .filter(Boolean),
    )
    .pipe(z.array(z.string().min(2).max(10)).max(8))
    .optional(),
  verifiedOnly: z
    .union([z.boolean(), z.enum(["true", "false"]).transform((v) => v === "true")])
    .optional(),
  availability: z.enum(values(Availability)).optional(),
  sort: z.enum(CREATOR_SEARCH_SORTS).default("relevant"),
  cursor: z.string().max(100).optional(),
  limit: z.coerce
    .number()
    .int()
    .min(1)
    .max(CREATOR_SEARCH_LIMITS.limitMax)
    .default(CREATOR_SEARCH_LIMITS.limitDefault),
});
export type CreatorSearchQuery = z.infer<typeof creatorSearchQuerySchema>;

/** Cursor meta plus the number of creators matching the filters (all pages). */
export interface CreatorSearchMeta extends CursorMeta {
  total: number;
}

/** Card data only - everything a search result tile renders. */
export interface CreatorSearchCard {
  id: string;
  username: string | null;
  displayName: string | null;
  avatarUrl: string | null;
  headline: string | null;
  city: { name: string; state: string } | null;
  /** Up to two category names. */
  niches: string[];
  totalFollowers: number;
  primaryPlatform: Platform | null;
  /** The creator's lowest rate, in paise (null when no rates yet). */
  startingPricePaise: number | null;
  rating: { average: number; count: number } | null;
  isVerified: boolean;
  availability: Availability;
  /**
   * Business viewers only: whether this business may message the creator yet (an application,
   * invite, offer, contract or accepted connection). Absent on cached / non-business payloads.
   */
  canMessage?: boolean;
}
