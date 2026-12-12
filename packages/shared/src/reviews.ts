import { z } from "zod";

import { cursorQuerySchema } from "./schemas";

// ---------------------------------------------------------------------------------------------
// T10: reviews both ways, one per approved contract.
// ---------------------------------------------------------------------------------------------

export const REVIEW_LIMITS = {
  /** business -> creator review text (matches ContractReview.text VarChar(1000)). */
  creatorReviewTextMax: 1000,
  /** creator -> business review text (matches BusinessReview.text VarChar(500)). */
  businessReviewTextMax: 500,
} as const;

const ratingSchema = z.number().int().min(1).max(5);

/** Business reviews the creator after the contract is approved. */
export const reviewCreatorSchema = z
  .object({
    rating: ratingSchema,
    text: z.string().trim().min(1).max(REVIEW_LIMITS.creatorReviewTextMax).optional(),
  })
  .strip();
export type ReviewCreatorInput = z.infer<typeof reviewCreatorSchema>;

/** Creator reviews the business after the contract is approved. */
export const reviewBusinessSchema = z
  .object({
    rating: ratingSchema,
    text: z.string().trim().min(1).max(REVIEW_LIMITS.businessReviewTextMax).optional(),
  })
  .strip();
export type ReviewBusinessInput = z.infer<typeof reviewBusinessSchema>;

export interface ContractReviewsView {
  contractId: string;
  /** Business -> creator review, if written. */
  ofCreator: { rating: number; text: string | null; createdAt: string } | null;
  /** Creator -> business review, if written. */
  ofBusiness: { rating: number; text: string | null; createdAt: string } | null;
}

// ---------------------------------------------------------------------------------------------
// T26: my reviews (received / given) for either side.
// ---------------------------------------------------------------------------------------------

export const REVIEW_DIRECTIONS = ["received", "given"] as const;
export type ReviewDirection = (typeof REVIEW_DIRECTIONS)[number];

export const myReviewsQuerySchema = cursorQuerySchema.extend({
  direction: z.enum(REVIEW_DIRECTIONS).default("received"),
});
export type MyReviewsQuery = z.infer<typeof myReviewsQuerySchema>;

export interface ReviewCounterpart {
  /** CreatorProfile or BusinessProfile id. */
  profileId: string;
  kind: "creator" | "business";
  name: string;
  avatarUrl: string | null;
  /** Creator username or business slug; null when unset. */
  handle: string | null;
}

export interface MyReviewView {
  id: string;
  contractId: string;
  contractTitle: string;
  rating: number;
  text: string | null;
  createdAt: string;
  /** Who wrote it (received) or who it is about (given). */
  counterpart: ReviewCounterpart;
}

export interface MyReviewsSummary {
  received: {
    average: number | null;
    count: number;
    /** Count per star, index 0 = 1 star ... index 4 = 5 stars. */
    distribution: [number, number, number, number, number];
  };
  givenCount: number;
  /** Finished contracts I have not reviewed yet (newest first, at most 10). */
  pending: { contractId: string; title: string; counterpartName: string }[];
}
