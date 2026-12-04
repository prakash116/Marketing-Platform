import { z } from "zod";
import { CREATOR_LIMITS, Platform, SampleKind, detectPlatform } from "./creator";

/*
 * Creator portfolio: experience, training, work items and portfolio settings.
 * Enum values must match the Prisma enums (the API has a sync test).
 */

const values = <T extends Record<string, string>>(o: T) =>
  Object.values(o) as [T[keyof T], ...T[keyof T][]];
const id = z.string().trim().min(1).max(64);
const isoDate = z.iso.date();

export const PORTFOLIO_LIMITS = {
  experiencesMax: 20,
  trainingsMax: 20,
  titleMax: 80,
  organisationMax: 80,
  locationMax: 80,
  descriptionMax: 500,
  yearMin: 1980,
} as const;

// ---------------------------------------------------------------------------------------------
// Experience
// ---------------------------------------------------------------------------------------------

export const ExperienceType = {
  BRAND_COLLAB: "BRAND_COLLAB",
  AGENCY: "AGENCY",
  FREELANCE: "FREELANCE",
  FULL_TIME: "FULL_TIME",
  EVENT: "EVENT",
} as const;
export type ExperienceType = (typeof ExperienceType)[keyof typeof ExperienceType];

export const EXPERIENCE_TYPES: { value: ExperienceType; label: string }[] = [
  { value: "BRAND_COLLAB", label: "Brand collaboration" },
  { value: "AGENCY", label: "Agency" },
  { value: "FREELANCE", label: "Freelance" },
  { value: "FULL_TIME", label: "Full-time" },
  { value: "EVENT", label: "Event" },
];

export const experienceSchema = z
  .object({
    title: z.string().trim().min(2).max(PORTFOLIO_LIMITS.titleMax),
    organisation: z.string().trim().min(1).max(PORTFOLIO_LIMITS.organisationMax),
    type: z.enum(values(ExperienceType)),
    /** YYYY-MM-DD (the day is ignored in the UI; months are enough). */
    startDate: isoDate,
    endDate: isoDate.nullish(),
    isCurrent: z.boolean().default(false),
    location: z.string().trim().max(PORTFOLIO_LIMITS.locationMax).nullish(),
    description: z.string().trim().max(PORTFOLIO_LIMITS.descriptionMax).nullish(),
    logoMediaId: id.nullish(),
  })
  .superRefine((v, ctx) => {
    const today = new Date().toISOString().slice(0, 10);
    if (v.startDate > today) {
      ctx.addIssue({ code: "custom", path: ["startDate"], message: "cannot be in the future" });
    }
    if (v.isCurrent && v.endDate) {
      ctx.addIssue({
        code: "custom",
        path: ["endDate"],
        message: "leave empty for a current role",
      });
    }
    if (!v.isCurrent && !v.endDate) {
      ctx.addIssue({
        code: "custom",
        path: ["endDate"],
        message: "add an end date or mark as current",
      });
    }
    if (v.endDate && v.endDate < v.startDate) {
      ctx.addIssue({ code: "custom", path: ["endDate"], message: "must be after the start date" });
    }
  });
export type ExperienceInput = z.infer<typeof experienceSchema>;

export interface ExperienceView {
  id: string;
  title: string;
  organisation: string;
  type: ExperienceType;
  startDate: string;
  endDate: string | null;
  isCurrent: boolean;
  location: string | null;
  description: string | null;
  logoUrl: string | null;
  order: number;
}

// ---------------------------------------------------------------------------------------------
// Training & certifications
// ---------------------------------------------------------------------------------------------

export const trainingSchema = z.object({
  name: z.string().trim().min(2).max(100),
  institute: z.string().trim().min(1).max(PORTFOLIO_LIMITS.organisationMax),
  year: z
    .number()
    .int()
    .min(PORTFOLIO_LIMITS.yearMin)
    .refine((y) => y <= new Date().getFullYear(), "cannot be in the future"),
  credentialUrl: z
    .url({ protocol: /^https?$/ })
    .max(500)
    .nullish(),
  certificateMediaId: id.nullish(),
});
export type TrainingInput = z.infer<typeof trainingSchema>;

export interface TrainingView {
  id: string;
  name: string;
  institute: string;
  year: number;
  credentialUrl: string | null;
  certificateUrl: string | null;
  certificateThumbUrl: string | null;
  order: number;
}

// ---------------------------------------------------------------------------------------------
// Work items (portfolio)
// ---------------------------------------------------------------------------------------------

const PLATFORM_LINK_MESSAGE =
  "Use an Instagram, YouTube, Facebook, Moj, Josh, LinkedIn, X or Snapchat link";

export const workMetricsSchema = z
  .object({
    views: z.number().int().min(0).max(1_000_000_000).optional(),
    likes: z.number().int().min(0).max(1_000_000_000).optional(),
    comments: z.number().int().min(0).max(1_000_000_000).optional(),
  })
  .strict();

const workCommon = {
  title: z.string().trim().min(1).max(100),
  brandName: z.string().trim().max(PORTFOLIO_LIMITS.organisationMax).nullish(),
  category: z.string().trim().max(40).nullish(),
  metrics: workMetricsSchema.nullish(),
  /** YYYY-MM-DD, not in the future. */
  publishedAt: isoDate
    .refine((d) => d <= new Date().toISOString().slice(0, 10), "cannot be in the future")
    .nullish(),
  isFeatured: z.boolean().default(false),
  /** A completed Aurevia project; the API checks it belongs to the creator. */
  contractId: id.nullish(),
};

const platformLink = z
  .url({ protocol: /^https?$/ })
  .max(500)
  .refine((u) => detectPlatform(u) !== null, PLATFORM_LINK_MESSAGE);

/**
 * One work item. IMAGE needs an uploaded media; the link kinds need a platform link and may
 * carry an uploaded thumbnail; CAMPAIGN is a free-form entry (link optional, thumbnail optional).
 */
export const workItemSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal(SampleKind.IMAGE), mediaId: id, ...workCommon }),
  z.object({
    kind: z.enum([SampleKind.LINK, SampleKind.VIDEO_LINK, SampleKind.REEL_LINK]),
    url: platformLink,
    thumbnailMediaId: id.nullish(),
    ...workCommon,
  }),
  z.object({
    kind: z.literal(SampleKind.CAMPAIGN),
    url: z
      .url({ protocol: /^https?$/ })
      .max(500)
      .nullish(),
    platform: z.enum(Object.values(Platform) as [Platform, ...Platform[]]).nullish(),
    thumbnailMediaId: id.nullish(),
    ...workCommon,
  }),
]);
export type WorkItemInput = z.infer<typeof workItemSchema>;

/**
 * Editable after creation: everything except the kind and its media/link. `isFeatured` loses
 * its default here on purpose, so a PATCH that does not mention it never un-features an item.
 */
export const updateWorkItemSchema = z
  .object({
    ...workCommon,
    isFeatured: z.boolean(),
    thumbnailMediaId: id.nullish(),
  })
  .partial();
export type UpdateWorkItemInput = z.infer<typeof updateWorkItemSchema>;

/** A completed Aurevia project the creator can add to the portfolio as a CAMPAIGN item. */
export interface ImportableContract {
  contractId: string;
  jobTitle: string;
  clientName: string;
  clientLogoUrl: string | null;
  completedAt: string;
  /** Already added to the portfolio. */
  imported: boolean;
}

export const WORK_ITEM_LIMITS = {
  max: CREATOR_LIMITS.samplesMax,
  featuredMax: CREATOR_LIMITS.featuredMax,
} as const;

// ---------------------------------------------------------------------------------------------
// Portfolio settings (section order/visibility, toggles, accent)
// ---------------------------------------------------------------------------------------------

/** Public page sections, in their default order. Hero and rates are always visible. */
export const PORTFOLIO_SECTIONS = [
  "about",
  "social",
  "work",
  "experience",
  "training",
  "rates",
  "reviews",
  "connections",
] as const;
export type PortfolioSectionKey = (typeof PORTFOLIO_SECTIONS)[number];

/** Sections the creator cannot hide. */
export const PORTFOLIO_LOCKED_SECTIONS: readonly PortfolioSectionKey[] = ["rates"];

/** Accent choices map to design tokens on the web side; never a raw colour. */
export const PORTFOLIO_ACCENTS = ["primary", "accent", "success", "info"] as const;
export type PortfolioAccent = (typeof PORTFOLIO_ACCENTS)[number];

export const portfolioSectionSchema = z.object({
  key: z.enum(PORTFOLIO_SECTIONS),
  visible: z.boolean(),
});
export type PortfolioSection = z.infer<typeof portfolioSectionSchema>;

export const DEFAULT_PORTFOLIO_SECTIONS: PortfolioSection[] = PORTFOLIO_SECTIONS.map((key) => ({
  key,
  visible: true,
}));

/**
 * Fill in missing sections (in default order, visible) and force the locked ones visible, so
 * a partial or stale saved value always renders every section exactly once.
 */
export function normalizeSections(saved: unknown): PortfolioSection[] {
  const parsed = z.array(portfolioSectionSchema).safeParse(saved);
  const known = parsed.success ? parsed.data : [];
  const seen = new Set<PortfolioSectionKey>();
  const out: PortfolioSection[] = [];
  for (const section of known) {
    if (seen.has(section.key)) continue;
    seen.add(section.key);
    out.push(section);
  }
  for (const key of PORTFOLIO_SECTIONS) {
    if (!seen.has(key)) out.push({ key, visible: true });
  }
  return out.map((s) => (PORTFOLIO_LOCKED_SECTIONS.includes(s.key) ? { ...s, visible: true } : s));
}

export const updatePortfolioSettingsSchema = z
  .object({
    sections: z
      .array(portfolioSectionSchema)
      .max(PORTFOLIO_SECTIONS.length)
      .refine((list) => new Set(list.map((s) => s.key)).size === list.length, "duplicate section"),
    showClientNames: z.boolean(),
    showFollowerCounts: z.boolean(),
    themeAccent: z.enum(PORTFOLIO_ACCENTS),
  })
  .partial();
export type UpdatePortfolioSettingsInput = z.infer<typeof updatePortfolioSettingsSchema>;

export interface PortfolioSettingsView {
  sections: PortfolioSection[];
  showClientNames: boolean;
  showFollowerCounts: boolean;
  themeAccent: PortfolioAccent;
  updatedAt: string;
}

// ---------------------------------------------------------------------------------------------
// Completeness score (server-computed, shown in the editor)
// ---------------------------------------------------------------------------------------------

/** What each section is worth; must add up to 100. */
export const PORTFOLIO_SCORE_WEIGHTS = {
  hero: 20,
  about: 15,
  social: 15,
  work: 20,
  experience: 10,
  training: 5,
  rates: 15,
} as const;
export type PortfolioScoreKey = keyof typeof PORTFOLIO_SCORE_WEIGHTS;

/** Work items needed before the Work section counts as done. */
export const PORTFOLIO_MIN_WORK_ITEMS = 3;

export interface PortfolioScoreInput {
  hasAvatar: boolean;
  hasCover: boolean;
  headline: string | null;
  bio: string | null;
  /** Creator types + categories together. */
  niche: number;
  platforms: number;
  workItems: number;
  experiences: number;
  trainings: number;
  rates: number;
}

export interface PortfolioScore {
  percent: number;
  /** Sections not yet done, in weight order (heaviest first). */
  missing: { key: PortfolioScoreKey; weight: number }[];
}

/** A section counts only when it has enough to render well on the public page. */
export function computePortfolioScore(input: PortfolioScoreInput): PortfolioScore {
  const done: Record<PortfolioScoreKey, boolean> = {
    hero: input.hasAvatar && input.hasCover && Boolean(input.headline?.trim()),
    about: Boolean(input.bio?.trim()) && input.niche > 0,
    social: input.platforms > 0,
    work: input.workItems >= PORTFOLIO_MIN_WORK_ITEMS,
    experience: input.experiences > 0,
    training: input.trainings > 0,
    rates: input.rates > 0,
  };
  let percent = 0;
  const missing: PortfolioScore["missing"] = [];
  for (const [key, weight] of Object.entries(PORTFOLIO_SCORE_WEIGHTS) as [
    PortfolioScoreKey,
    number,
  ][]) {
    if (done[key]) percent += weight;
    else missing.push({ key, weight });
  }
  missing.sort((a, b) => b.weight - a.weight);
  return { percent, missing };
}

/** `{ ids }` in the new order; must list every item exactly once. */
export const reorderSchema = z.object({
  ids: z
    .array(id)
    .min(1)
    .max(50)
    .refine((ids) => new Set(ids).size === ids.length, "ids must be unique"),
});
export type ReorderInput = z.infer<typeof reorderSchema>;
