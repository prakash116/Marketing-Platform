import { type Prisma } from "@prisma/client";

/**
 * The single definition of "this job suits this creator", used from both directions:
 * the creator's "Jobs for you" list and the JOB_MATCH alerts sent when a job is published.
 *
 *  - location: the job has no city (remote) or is in the creator's city
 *  - niche: when both sides have niches, at least one creator type or category overlaps
 *  - price: the creator's lowest rate fits the job's top budget (no rates yet = fits)
 */

export interface CreatorMatchProfile {
  cityId: string | null;
  typeIds: string[];
  categoryIds: string[];
  /** Lowest rate in paise, 0 when the creator has no rates. */
  lowestRatePaise: number;
}

export interface JobMatchProfile {
  cityId: string | null;
  creatorTypeIds: string[];
  categoryIds: string[];
  budgetMaxPaise: number;
}

/** Open jobs that match a creator. */
export function jobsMatchingCreator(c: CreatorMatchProfile): Prisma.JobWhereInput {
  return {
    status: "OPEN",
    applyBy: { gt: new Date() },
    budgetMaxPaise: { gte: c.lowestRatePaise },
    business: { deletedAt: null },
    // Two separate OR groups (city, niche) must both hold, so they go under AND —
    // spreading two `OR` keys into one object would silently drop the first.
    AND: [
      ...(c.cityId ? [{ OR: [{ cityId: c.cityId }, { cityId: null }] }] : []),
      ...(c.typeIds.length || c.categoryIds.length
        ? [
            {
              OR: [
                ...(c.typeIds.length ? [{ creatorTypeIds: { hasSome: c.typeIds } }] : []),
                ...(c.categoryIds.length ? [{ categoryIds: { hasSome: c.categoryIds } }] : []),
              ],
            },
          ]
        : []),
    ],
  };
}

/** ACTIVE creators that match a job (the mirror image of `jobsMatchingCreator`). */
export function creatorsMatchingJob(j: JobMatchProfile): Prisma.CreatorProfileWhereInput {
  return {
    status: "ACTIVE",
    user: { deletedAt: null, status: "ACTIVE" },
    AND: [
      ...(j.cityId ? [{ OR: [{ cityId: j.cityId }, { cityId: null }] }] : []),
      ...(j.creatorTypeIds.length || j.categoryIds.length
        ? [
            {
              OR: [
                // A creator with no niches at all still matches, as on the creator side.
                { AND: [{ types: { none: {} } }, { categories: { none: {} } }] },
                ...(j.creatorTypeIds.length
                  ? [{ types: { some: { creatorTypeId: { in: j.creatorTypeIds } } } }]
                  : []),
                ...(j.categoryIds.length
                  ? [{ categories: { some: { categoryId: { in: j.categoryIds } } } }]
                  : []),
              ],
            },
          ]
        : []),
      {
        OR: [
          { rates: { none: {} } },
          { rates: { some: { pricePaise: { lte: j.budgetMaxPaise } } } },
        ],
      },
    ],
  };
}
