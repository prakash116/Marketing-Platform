import { z } from "zod";

import { type Deliverable, GSTIN_REGEX, type PublicViewerState } from "./creator";
import { type CreatorSearchCard } from "./creator-search";
import { cuidSchema } from "./schemas";
import { trimChar } from "./slug";

export const BUSINESS_LIMITS = {
  businessNameMax: 120,
  categoryMax: 60,
  billingAddressMax: 300,
  slugMin: 3,
  slugMax: 40,
  taglineMax: 80,
  aboutMax: 1000,
  addressLineMax: 200,
  websiteMax: 200,
  languagesMax: 8,
  legalNameMax: 160,
  socialMax: 200,
  /// Days before the slug can be changed again.
  slugChangeCooldownDays: 30,
} as const;

export const BUSINESS_ACCOUNT_TYPES = ["BUSINESS", "AGENCY"] as const;
export type BusinessAccountType = (typeof BUSINESS_ACCOUNT_TYPES)[number];

export const TEAM_SIZES = ["SOLO", "T2_10", "T11_50", "T51_200", "T200_PLUS"] as const;
export type TeamSize = (typeof TEAM_SIZES)[number];

/** Human label per team-size range (UI copy may override). */
export const TEAM_SIZE_LABELS: Record<TeamSize, string> = {
  SOLO: "Solo",
  T2_10: "2–10",
  T11_50: "11–50",
  T51_200: "51–200",
  T200_PLUS: "200+",
};

/// Lowercase, 3-40 chars of a-z 0-9 -, no leading/trailing or double hyphen.
export const BUSINESS_SLUG_REGEX = /^[a-z0-9](?:-?[a-z0-9]){2,39}$/;

export const businessSlugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(BUSINESS_LIMITS.slugMin)
  .max(BUSINESS_LIMITS.slugMax)
  .regex(BUSINESS_SLUG_REGEX, "use a-z, 0-9 and single hyphens");

/** Derive a slug candidate from a business name (may need a numeric suffix for uniqueness). */
export function slugifyBusinessName(name: string): string {
  const collapsed = name
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-");
  // Runs of non-alphanumerics are already one hyphen each, so only the ends need trimming.
  const slug = trimChar(trimChar(collapsed, "-").slice(0, BUSINESS_LIMITS.slugMax), "-");
  return slug.length >= BUSINESS_LIMITS.slugMin ? slug : slug.padEnd(BUSINESS_LIMITS.slugMin, "0");
}

const socialHandle = z.string().trim().min(1).max(BUSINESS_LIMITS.socialMax);

/** Handles or full URLs; unknown keys stripped. */
export const businessSocialsSchema = z.object({
  instagram: socialHandle.nullable().optional(),
  youtube: socialHandle.nullable().optional(),
  facebook: socialHandle.nullable().optional(),
  linkedin: socialHandle.nullable().optional(),
  x: socialHandle.nullable().optional(),
});
export type BusinessSocials = z.infer<typeof businessSocialsSchema>;

export const PINCODE_REGEX = /^[1-9][0-9]{5}$/;

export const billingAddressSchema = z.object({
  line1: z.string().trim().min(1).max(200),
  line2: z.string().trim().max(200).nullable().optional(),
  city: z.string().trim().min(1).max(80),
  state: z.string().trim().min(1).max(80),
  pincode: z.string().trim().regex(PINCODE_REGEX, "must be a 6-digit PIN code"),
});
export type BillingAddress = z.infer<typeof billingAddressSchema>;

export const updateBusinessBillingSchema = z.object({
  legalName: z.string().trim().min(1).max(BUSINESS_LIMITS.legalNameMax),
  gstin: z
    .string()
    .trim()
    .toUpperCase()
    .regex(GSTIN_REGEX, "must be a 15-character GSTIN")
    .nullable()
    .optional(),
  billingAddress: billingAddressSchema,
  invoiceEmail: z.email().trim().toLowerCase().max(120),
});
export type UpdateBusinessBillingInput = z.infer<typeof updateBusinessBillingSchema>;

const currentYear = new Date().getFullYear();

/**
 * Optional sections of the public /b/[slug] page the owner can hide. Rating and creator reviews
 * are deliberately not here: they always show, so creators can judge who they work with.
 */
export const BUSINESS_VISIBILITY_KEYS = [
  "openJobs",
  "collaborations",
  "connections",
  "stats",
] as const;
export type BusinessVisibilityKey = (typeof BUSINESS_VISIBILITY_KEYS)[number];
export type BusinessVisibility = Record<BusinessVisibilityKey, boolean>;
export const DEFAULT_BUSINESS_VISIBILITY: BusinessVisibility = {
  openJobs: true,
  collaborations: true,
  connections: true,
  stats: true,
};
export const businessVisibilitySchema = z.object({
  openJobs: z.boolean(),
  collaborations: z.boolean(),
  connections: z.boolean(),
  stats: z.boolean(),
});

/** Stored JSON -> full visibility map (unknown keys dropped, missing ones visible). */
export function parseBusinessVisibility(value: unknown): BusinessVisibility {
  const parsed = businessVisibilitySchema.partial().safeParse(value ?? {});
  return { ...DEFAULT_BUSINESS_VISIBILITY, ...(parsed.success ? parsed.data : {}) };
}

/** PATCH /businesses/me - every field optional; unknown fields stripped. */
export const patchBusinessProfileSchema = z
  .object({
    businessName: z.string().trim().min(1).max(BUSINESS_LIMITS.businessNameMax),
    accountType: z.enum(BUSINESS_ACCOUNT_TYPES),
    categoryId: cuidSchema.nullable(),
    cityId: cuidSchema.nullable(),
    state: z.string().trim().min(1).max(80).nullable(),
    addressLine: z.string().trim().max(BUSINESS_LIMITS.addressLineMax).nullable(),
    tagline: z.string().trim().max(BUSINESS_LIMITS.taglineMax).nullable(),
    about: z.string().trim().max(BUSINESS_LIMITS.aboutMax).nullable(),
    website: z
      .url({ protocol: /^https?$/ })
      .max(BUSINESS_LIMITS.websiteMax)
      .nullable(),
    socials: businessSocialsSchema.nullable(),
    foundedYear: z.number().int().min(1900).max(currentYear).nullable(),
    teamSize: z.enum(TEAM_SIZES).nullable(),
    languages: z.array(z.string().trim().min(2).max(10)).max(BUSINESS_LIMITS.languagesMax),
    logoMediaId: cuidSchema.nullable(),
    coverMediaId: cuidSchema.nullable(),
    /** Merged into the stored map; only the keys sent change. */
    visibility: businessVisibilitySchema.partial(),
  })
  .partial();
export type PatchBusinessProfileInput = z.infer<typeof patchBusinessProfileSchema>;

export const updateBusinessSchema = z.object({
  businessName: z.string().trim().min(1).max(BUSINESS_LIMITS.businessNameMax),
  category: z.string().trim().min(1).max(BUSINESS_LIMITS.categoryMax),
  cityId: cuidSchema.nullable().optional(),
  logoMediaId: cuidSchema.nullable().optional(),
  gstin: z
    .string()
    .trim()
    .toUpperCase()
    .regex(GSTIN_REGEX, "must be a 15-character GSTIN")
    .nullable()
    .optional(),
  billingAddress: z.string().trim().max(BUSINESS_LIMITS.billingAddressMax).nullable().optional(),
});
export type UpdateBusinessInput = z.infer<typeof updateBusinessSchema>;

export interface BusinessCityView {
  id: string;
  name: string;
  state: string;
}

export interface BusinessMe {
  id: string;
  businessName: string | null;
  category: string | null;
  city: BusinessCityView | null;
  logoUrl: string | null;
  gstin: string | null;
  billingAddress: string | null;
  onboardingCompleted: boolean;
}

// ---------- completion & onboarding ----------

/** Weights sum to 100; see docs/business-audit.md T2. */
export const BUSINESS_COMPLETION_WEIGHTS = {
  basics: 25,
  branding: 15,
  about: 15,
  socials: 10,
  billing: 20,
  verified: 15,
} as const;

export interface BusinessCompletionInput {
  businessName: string | null;
  categoryId: string | null;
  cityId: string | null;
  logoMediaId: string | null;
  coverMediaId: string | null;
  about: string | null;
  socials: BusinessSocials | null;
  legalName: string | null;
  billingAddress: unknown;
  invoiceEmail: string | null;
  verificationStatus: string;
}

export function computeBusinessCompletion(p: BusinessCompletionInput): number {
  const w = BUSINESS_COMPLETION_WEIGHTS;
  let score = 0;
  if (p.businessName && p.categoryId && p.cityId) score += w.basics;
  if (p.logoMediaId && p.coverMediaId) score += w.branding;
  if (p.about && p.about.trim().length > 0) score += w.about;
  if (p.socials && Object.values(p.socials).some((v) => typeof v === "string" && v.length > 0))
    score += w.socials;
  if (p.legalName && p.billingAddress && p.invoiceEmail) score += w.billing;
  if (p.verificationStatus === "VERIFIED") score += w.verified;
  return score;
}

export const BUSINESS_ONBOARDING_STEPS = 5;

export const setBusinessSlugSchema = z.object({ slug: businessSlugSchema });
export type SetBusinessSlugInput = z.infer<typeof setBusinessSlugSchema>;

export const businessOnboardingStepSchema = z.object({
  step: z.number().int().min(0).max(BUSINESS_ONBOARDING_STEPS),
});
export type BusinessOnboardingStepInput = z.infer<typeof businessOnboardingStepSchema>;

export const businessSlugAvailableQuerySchema = z.object({ s: businessSlugSchema });

// ---------- views ----------

export interface BusinessBillingView {
  legalName: string | null;
  gstin: string | null;
  billingAddress: BillingAddress | null;
  invoiceEmail: string | null;
}

export interface BusinessCategoryView {
  id: string;
  slug: string;
  name: string;
}

/** GET /businesses/me - the full own-profile view the editor and shell read. */
export interface BusinessProfileMe {
  id: string;
  slug: string | null;
  /** Earliest time the slug may change again (null = changeable now). */
  slugChangeAllowedAt: string | null;
  businessName: string | null;
  accountType: BusinessAccountType;
  category: BusinessCategoryView | null;
  city: BusinessCityView | null;
  state: string | null;
  addressLine: string | null;
  logoUrl: string | null;
  coverUrl: string | null;
  tagline: string | null;
  about: string | null;
  website: string | null;
  socials: BusinessSocials | null;
  foundedYear: number | null;
  teamSize: TeamSize | null;
  languages: string[];
  verificationStatus: string;
  status: string;
  onboardingStep: number;
  onboardingCompleted: boolean;
  completionPercent: number;
  /** Which optional public sections are shown. */
  visibility: BusinessVisibility;
}

// ---------- verification ----------

export const BUSINESS_VERIFICATION_LIMITS = { proofMin: 1, proofMax: 3, noteMax: 500 } as const;

export const submitBusinessVerificationSchema = z.object({
  proofMediaIds: z
    .array(cuidSchema)
    .min(BUSINESS_VERIFICATION_LIMITS.proofMin)
    .max(BUSINESS_VERIFICATION_LIMITS.proofMax),
  note: z.string().trim().max(BUSINESS_VERIFICATION_LIMITS.noteMax).nullable().optional(),
});
export type SubmitBusinessVerificationInput = z.infer<typeof submitBusinessVerificationSchema>;

export interface BusinessVerificationView {
  status: "NONE" | "PENDING" | "VERIFIED" | "REJECTED";
  /** Reviewer's reason when the last request was rejected. */
  reason: string | null;
  submittedAt: string | null;
}

// ---------- shortlists ----------

export const SHORTLIST_LIMITS = { lists: 20, creators: 200, nameMax: 60, noteMax: 300 } as const;

export const createShortlistSchema = z.object({
  name: z.string().trim().min(1).max(SHORTLIST_LIMITS.nameMax),
});
export type CreateShortlistInput = z.infer<typeof createShortlistSchema>;

export const addShortlistItemSchema = z.object({
  creatorId: cuidSchema,
  note: z.string().trim().max(SHORTLIST_LIMITS.noteMax).nullable().optional(),
});
export type AddShortlistItemInput = z.infer<typeof addShortlistItemSchema>;

export const updateShortlistItemSchema = z.object({
  note: z.string().trim().max(SHORTLIST_LIMITS.noteMax).nullable(),
});
export type UpdateShortlistItemInput = z.infer<typeof updateShortlistItemSchema>;

/** GET /businesses/me/shortlists - `creatorId` adds `hasCreator` to each list. */
export const shortlistListQuerySchema = z.object({
  creatorId: cuidSchema.optional(),
});
export type ShortlistListQuery = z.infer<typeof shortlistListQuerySchema>;

export interface ShortlistSummary {
  id: string;
  name: string;
  creatorCount: number;
  updatedAt: string;
  /** Only when the list was requested with `?creatorId=`: is that creator in this list. */
  hasCreator?: boolean;
}

export interface ShortlistItemView {
  creator: CreatorSearchCard;
  note: string | null;
  addedAt: string;
}

/** GET /businesses/me/shortlists/:id - newest additions first. */
export interface ShortlistDetail extends ShortlistSummary {
  items: ShortlistItemView[];
}

// ---------------------------------------------------------------------------------------------
// T13: public business profile
// ---------------------------------------------------------------------------------------------

export interface PublicBusinessJob {
  id: string;
  title: string;
  budgetMinPaise: number;
  budgetMaxPaise: number;
  deliverables: Deliverable[];
  applyBy: string;
  cityName: string | null;
}

export interface PublicBusinessPerson {
  name: string;
  username: string | null;
  avatarUrl: string | null;
}

export interface PublicBusinessCollaboration {
  creator: PublicBusinessPerson;
  title: string;
  completedAt: string;
}

export interface PublicBusinessReview {
  rating: number;
  text: string | null;
  createdAt: string;
  creator: PublicBusinessPerson;
}

export interface PublicBusinessProfile {
  /** Opaque business profile id: the target for Connect and Message (like a creator's inviteId). */
  id: string;
  slug: string;
  businessName: string;
  accountType: BusinessAccountType;
  accountTypeLabel: string;
  logoUrl: string | null;
  coverUrl: string | null;
  tagline: string | null;
  about: string | null;
  category: string | null;
  city: { name: string; state: string } | null;
  website: string | null;
  socials: Record<string, string>;
  foundedYear: number | null;
  teamSize: TeamSize | null;
  teamSizeLabel: string | null;
  languages: string[];
  isVerified: boolean;
  stats: {
    jobsPosted: number;
    creatorsHired: number;
    rating: { average: number; count: number } | null;
  };
  openJobs: PublicBusinessJob[];
  collaborations: PublicBusinessCollaboration[];
  reviews: PublicBusinessReview[];
  connections: number;
  connectionsPreview: PublicBusinessPerson[];
  /** Sections the owner hid are also emptied server-side; this lets the page omit them. */
  sections: BusinessVisibility;
  viewer: PublicViewerState;
}

// ---------------------------------------------------------------------------------------------
// T15: soft delete / restore
// ---------------------------------------------------------------------------------------------

export const BUSINESS_DELETION = {
  /** Days a soft-deleted business can still be restored before it is anonymised. */
  restoreWindowDays: 30,
  reasonMax: 500,
} as const;

export const deleteBusinessSchema = z
  .object({ reason: z.string().trim().min(1).max(BUSINESS_DELETION.reasonMax).optional() })
  .strip();
export type DeleteBusinessInput = z.infer<typeof deleteBusinessSchema>;

/** Why the business cannot be deleted right now; every count must be 0 to proceed. */
export interface BusinessDeletionBlockers {
  jobsWithHires: number;
  activeContracts: number;
  pendingPayments: number;
}

export interface BusinessDeletionStatus {
  canDelete: boolean;
  blockers: BusinessDeletionBlockers;
  /** Set when the business is already soft-deleted. */
  deletedAt: string | null;
  /** Last moment the business can be restored. */
  restoreBy: string | null;
}
