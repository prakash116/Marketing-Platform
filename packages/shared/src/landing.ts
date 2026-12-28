import { z } from "zod";

import { type PaymentRates } from "./payments";

// ---------------------------------------------------------------------------------------------
// Landing page: public, cached, read-only rows for `/`.
// ---------------------------------------------------------------------------------------------

export const LANDING_LIMITS = {
  featuredCreatorsMax: 12,
  featuredCreatorsDefault: 4,
  featuredReviewsMax: 12,
  featuredReviewsDefault: 4,
} as const;

/** `?limit=4` for the featured creator and review rows. */
export const featuredCreatorsQuerySchema = z.object({
  limit: z.coerce
    .number()
    .int()
    .min(1)
    .max(LANDING_LIMITS.featuredCreatorsMax)
    .default(LANDING_LIMITS.featuredCreatorsDefault),
});
export type FeaturedCreatorsQuery = z.infer<typeof featuredCreatorsQuerySchema>;

export const featuredReviewsQuerySchema = z.object({
  limit: z.coerce
    .number()
    .int()
    .min(1)
    .max(LANDING_LIMITS.featuredReviewsMax)
    .default(LANDING_LIMITS.featuredReviewsDefault),
});
export type FeaturedReviewsQuery = z.infer<typeof featuredReviewsQuerySchema>;

/**
 * The platform's current rates, for the public pricing page. Percentages only: the business
 * pays `platformFeePercent` (plus GST on that fee) on top of the agreed amount; the creator's
 * payout has `creatorCommissionPercent` and `tdsPercent` deducted. Read from the Setting table.
 */
export type PublicPricing = PaymentRates;

/** Live counters on the landing page. Money in paise. */
export interface PublicStats {
  /** ACTIVE creators with a public page. */
  creators: number;
  /** ACTIVE, non-deleted businesses with a public page. */
  businesses: number;
  /** Every job ever published (open or closed). */
  jobsPosted: number;
  /** Sum of payouts actually paid to creators. */
  paidOutPaise: number;
  /** When these counts were computed (ISO). Shown next to the numbers so nobody reads a cached
   *  figure as live. */
  asOf: string;
}

/** A 5-star business → creator review the creator agreed to feature. No private fields. */
export interface FeaturedReview {
  id: string;
  rating: number;
  text: string;
  createdAt: string;
  creator: { name: string; username: string | null; avatarUrl: string | null };
  business: { name: string; slug: string | null; logoUrl: string | null };
}

/** Editorial quote shown on the landing page (seeded, admin-managed later). */
export interface Testimonial {
  id: string;
  name: string;
  role: string;
  business: string;
  city: string;
  quote: string;
  rating: number;
  avatarUrl: string | null;
  /** Written by us as an illustration (invented name and business), not a real customer. The
   *  landing page labels these so they are never read as reviews. */
  isSample: boolean;
}
