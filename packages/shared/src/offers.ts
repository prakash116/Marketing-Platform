import { z } from "zod";

import { Deliverable } from "./creator";
import { JOB_LIMITS } from "./jobs";
import { cuidSchema, cursorQuerySchema, enumValues } from "./schemas";

export const OFFER_LIMITS = {
  titleMax: 120,
  briefMax: 2000,
  messageMax: 1000,
  deliverablesMax: 10,
  /** PENDING offers expire this many days after they are sent. */
  expiryDays: 7,
} as const;

export const OfferStatus = {
  PENDING: "PENDING",
  ACCEPTED: "ACCEPTED",
  DECLINED: "DECLINED",
  WITHDRAWN: "WITHDRAWN",
  EXPIRED: "EXPIRED",
} as const;
export type OfferStatus = (typeof OfferStatus)[keyof typeof OfferStatus];

export const createOfferSchema = z.object({
  creatorId: cuidSchema,
  title: z.string().trim().min(3).max(OFFER_LIMITS.titleMax),
  brief: z.string().trim().min(10).max(OFFER_LIMITS.briefMax),
  deliverables: z
    .array(z.enum(enumValues(Deliverable)))
    .min(1)
    .max(OFFER_LIMITS.deliverablesMax),
  amountPaise: z.number().int().min(JOB_LIMITS.budgetMinPaise).max(JOB_LIMITS.budgetMaxPaise),
  deliverBy: z.coerce.date(),
  message: z.string().trim().max(OFFER_LIMITS.messageMax).nullable().optional(),
});
export type CreateOfferInput = z.infer<typeof createOfferSchema>;

/** List tabs on both sides: waiting for an answer, turned into a contract, everything else. */
export const OFFER_TABS = ["pending", "accepted", "closed"] as const;
export type OfferTab = (typeof OFFER_TABS)[number];
/**
 * Statuses per tab. A PENDING offer past its expiresAt counts as closed even before the
 * expiry sweep has persisted EXPIRED (the API applies that on top of this map).
 */
export const OFFER_TAB_STATUSES: Record<OfferTab, OfferStatus[]> = {
  pending: [OfferStatus.PENDING],
  accepted: [OfferStatus.ACCEPTED],
  closed: [OfferStatus.DECLINED, OfferStatus.WITHDRAWN, OfferStatus.EXPIRED],
};
export type OfferCounts = Record<OfferTab, number>;

export const offerListQuerySchema = cursorQuerySchema.extend({
  status: z.enum(enumValues(OfferStatus)).optional(),
  tab: z.enum(OFFER_TABS).optional(),
});
export type OfferListQuery = z.infer<typeof offerListQuerySchema>;

export interface OfferView {
  id: string;
  title: string;
  brief: string;
  deliverables: Deliverable[];
  amountPaise: number;
  deliverBy: string;
  message: string | null;
  status: OfferStatus;
  expiresAt: string;
  respondedAt: string | null;
  createdAt: string;
  /** The contract created when the offer was accepted. */
  contractId: string | null;
  creator: {
    id: string;
    username: string | null;
    displayName: string | null;
    avatarUrl: string | null;
    isVerified: boolean;
  };
  business: {
    id: string;
    name: string | null;
    logoUrl: string | null;
    slug: string | null;
  };
}
