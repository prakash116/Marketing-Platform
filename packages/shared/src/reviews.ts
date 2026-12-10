import { z } from "zod";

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
