import { z } from "zod";
import { pageQuerySchema } from "./schemas";

// ---------------------------------------------------------------------------------------------
// Enums (values must match the Prisma enums; the API has a test for that)
// ---------------------------------------------------------------------------------------------

export const CreatorStatus = { DRAFT: "DRAFT", ACTIVE: "ACTIVE", SUSPENDED: "SUSPENDED" } as const;
export type CreatorStatus = (typeof CreatorStatus)[keyof typeof CreatorStatus];

export const VerificationStatus = {
  NONE: "NONE",
  PENDING: "PENDING",
  VERIFIED: "VERIFIED",
  REJECTED: "REJECTED",
} as const;
export type VerificationStatus = (typeof VerificationStatus)[keyof typeof VerificationStatus];

export const VerificationRequestStatus = {
  PENDING: "PENDING",
  APPROVED: "APPROVED",
  REJECTED: "REJECTED",
} as const;
export type VerificationRequestStatus =
  (typeof VerificationRequestStatus)[keyof typeof VerificationRequestStatus];

export const Gender = {
  MALE: "MALE",
  FEMALE: "FEMALE",
  NON_BINARY: "NON_BINARY",
  PREFER_NOT_TO_SAY: "PREFER_NOT_TO_SAY",
} as const;
export type Gender = (typeof Gender)[keyof typeof Gender];

export const Platform = {
  INSTAGRAM: "INSTAGRAM",
  YOUTUBE: "YOUTUBE",
  FACEBOOK: "FACEBOOK",
  MOJ: "MOJ",
  JOSH: "JOSH",
  LINKEDIN: "LINKEDIN",
  X: "X",
  SNAPCHAT: "SNAPCHAT",
  OTHER: "OTHER",
} as const;
export type Platform = (typeof Platform)[keyof typeof Platform];

export const Deliverable = {
  INSTA_REEL: "INSTA_REEL",
  INSTA_STORY: "INSTA_STORY",
  INSTA_POST: "INSTA_POST",
  YT_VIDEO: "YT_VIDEO",
  YT_SHORT: "YT_SHORT",
  STORE_VISIT: "STORE_VISIT",
  EVENT_APPEARANCE: "EVENT_APPEARANCE",
  UGC_VIDEO: "UGC_VIDEO",
  CUSTOM: "CUSTOM",
} as const;
export type Deliverable = (typeof Deliverable)[keyof typeof Deliverable];

export const Availability = { OPEN: "OPEN", BUSY: "BUSY", NOT_AVAILABLE: "NOT_AVAILABLE" } as const;
export type Availability = (typeof Availability)[keyof typeof Availability];

export const WorkMode = { REMOTE: "REMOTE", ON_SITE: "ON_SITE", TRAVEL: "TRAVEL" } as const;
export type WorkMode = (typeof WorkMode)[keyof typeof WorkMode];

export const SampleKind = {
  IMAGE: "IMAGE",
  LINK: "LINK",
  VIDEO_LINK: "VIDEO_LINK",
  REEL_LINK: "REEL_LINK",
  CAMPAIGN: "CAMPAIGN",
} as const;
export type SampleKind = (typeof SampleKind)[keyof typeof SampleKind];

const values = <T extends Record<string, string>>(o: T) =>
  Object.values(o) as [T[keyof T], ...T[keyof T][]];

// ---------------------------------------------------------------------------------------------
// Limits & static lookups
// ---------------------------------------------------------------------------------------------

export const CREATOR_LIMITS = {
  usernameMin: 3,
  usernameMax: 30,
  usernameChangeDays: 30,
  bioMax: 1000,
  headlineMax: 80,
  audienceCitiesMax: 5,
  displayNameMax: 60,
  languagesMax: 10,
  typesMax: 5,
  categoriesMax: 5,
  platformsMax: 10,
  ratesMax: 20,
  /** Work items (portfolio), of which at most `featuredMax` are featured. */
  samplesMax: 30,
  featuredMax: 3,
  verificationScreenshotsMax: 3,
  /** ₹1 crore, in paise. */
  priceMaxPaise: 1_000_000_000,
  priceMinPaise: 100,
} as const;

/** The onboarding wizard has 6 steps; step 6 saved = onboarding finished. */
export const ONBOARDING_STEPS = 6;

export const LANGUAGES = [
  { code: "hi", label: "Hindi" },
  { code: "en", label: "English" },
  { code: "pa", label: "Punjabi" },
  { code: "bn", label: "Bengali" },
  { code: "mr", label: "Marathi" },
  { code: "gu", label: "Gujarati" },
  { code: "ta", label: "Tamil" },
  { code: "te", label: "Telugu" },
  { code: "kn", label: "Kannada" },
  { code: "ml", label: "Malayalam" },
  { code: "ur", label: "Urdu" },
  { code: "or", label: "Odia" },
  { code: "as", label: "Assamese" },
  { code: "bho", label: "Bhojpuri" },
] as const;
export const LANGUAGE_CODES = LANGUAGES.map((l) => l.code) as [string, ...string[]];

export const PLATFORMS: { value: Platform; label: string; hosts: string[] }[] = [
  { value: "INSTAGRAM", label: "Instagram", hosts: ["instagram.com", "instagr.am"] },
  { value: "YOUTUBE", label: "YouTube", hosts: ["youtube.com", "youtu.be"] },
  { value: "FACEBOOK", label: "Facebook", hosts: ["facebook.com", "fb.com", "fb.watch"] },
  { value: "MOJ", label: "Moj", hosts: ["mojapp.in"] },
  { value: "JOSH", label: "Josh", hosts: ["myjosh.in"] },
  { value: "LINKEDIN", label: "LinkedIn", hosts: ["linkedin.com"] },
  { value: "X", label: "X (Twitter)", hosts: ["x.com", "twitter.com"] },
  { value: "SNAPCHAT", label: "Snapchat", hosts: ["snapchat.com"] },
  { value: "OTHER", label: "Other", hosts: [] },
];

export const DELIVERABLES: { value: Deliverable; label: string }[] = [
  { value: "INSTA_REEL", label: "Instagram Reel" },
  { value: "INSTA_STORY", label: "Instagram Story" },
  { value: "INSTA_POST", label: "Instagram Post" },
  { value: "YT_VIDEO", label: "YouTube Video" },
  { value: "YT_SHORT", label: "YouTube Short" },
  { value: "STORE_VISIT", label: "Store Visit" },
  { value: "EVENT_APPEARANCE", label: "Event Appearance" },
  { value: "UGC_VIDEO", label: "UGC Video" },
  { value: "CUSTOM", label: "Custom" },
];

export function deliverableLabel(deliverable: Deliverable, customLabel?: string | null): string {
  if (deliverable === "CUSTOM" && customLabel) return customLabel;
  return DELIVERABLES.find((d) => d.value === deliverable)?.label ?? deliverable;
}

function hostOf(url: string): string | null {
  try {
    const u = new URL(url);
    if (u.protocol !== "https:" && u.protocol !== "http:") return null;
    return u.hostname.toLowerCase().replace(/^(www\.|m\.|mobile\.)/, "");
  } catch {
    return null;
  }
}

/** Which known platform a URL belongs to (null for unknown sites or invalid URLs). */
export function detectPlatform(url: string): Exclude<Platform, "OTHER"> | null {
  const host = hostOf(url);
  if (!host) return null;
  const match = PLATFORMS.find((p) => p.hosts.some((h) => host === h || host.endsWith(`.${h}`)));
  return match && match.value !== "OTHER" ? match.value : null;
}

/** Does `url` belong to `platform`? OTHER accepts any http(s) URL. */
export function isPlatformUrl(platform: Platform, url: string): boolean {
  if (platform === "OTHER") return hostOf(url) !== null;
  return detectPlatform(url) === platform;
}

/** 950 → "950", 12_400 → "12.4K", 1_200_000 → "1.2M". */
export function formatFollowers(n: number): string {
  const units = [
    { v: 1e9, s: "B" },
    { v: 1e6, s: "M" },
    { v: 1e3, s: "K" },
  ];
  for (const [i, u] of units.entries()) {
    if (n >= u.v) {
      const rounded = Math.round((n / u.v) * 10) / 10;
      // 999_950 rounds to "1000K" → show "1M" instead
      if (rounded >= 1000 && i > 0)
        return `${Math.round((n / units[i - 1]!.v) * 10) / 10}${units[i - 1]!.s}`;
      return `${rounded.toString().replace(/\.0$/, "")}${u.s}`;
    }
  }
  return String(Math.max(0, Math.floor(n)));
}

// ---------------------------------------------------------------------------------------------
// Username
// ---------------------------------------------------------------------------------------------

/** 3–30 chars, a–z 0–9 . _ ; starts/ends with a letter or digit; no ".." "__" "._". */
export const USERNAME_REGEX = /^(?=.{3,30}$)[a-z0-9](?:[a-z0-9]|[._](?![._]))*[a-z0-9]$/;

export const RESERVED_USERNAMES = new Set([
  "about",
  "account",
  "admin",
  "administrator",
  "api",
  "app",
  "assets",
  "aurevia",
  "auth",
  "billing",
  "blog",
  "brand",
  "brands",
  "business",
  "businesses",
  "c",
  "careers",
  "cdn",
  "contact",
  "creator",
  "creators",
  "dashboard",
  "docs",
  "earnings",
  "explore",
  "help",
  "home",
  "jobs",
  "legal",
  "login",
  "logout",
  "mail",
  "me",
  "media",
  "messages",
  "mod",
  "moderator",
  "null",
  "official",
  "onboarding",
  "payments",
  "portfolio",
  "pricing",
  "privacy",
  "profile",
  "register",
  "root",
  "search",
  "security",
  "settings",
  "signup",
  "staff",
  "static",
  "status",
  "support",
  "system",
  "team",
  "terms",
  "undefined",
  "verification",
  "www",
]);

export const usernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(USERNAME_REGEX, "3–30 characters: a–z, 0–9, dot or underscore (not at the start/end)")
  .refine((u) => !RESERVED_USERNAMES.has(u), "This username is reserved");

// ---------------------------------------------------------------------------------------------
// Request schemas
// ---------------------------------------------------------------------------------------------

const id = z.string().trim().min(1).max(64);
const uniqueIds = (max: number) =>
  z
    .array(id)
    .max(max)
    .refine((ids) => new Set(ids).size === ids.length, "ids must be unique");

export const updateCreatorSchema = z.object({
  displayName: z.string().trim().min(2).max(CREATOR_LIMITS.displayNameMax).optional(),
  bio: z.string().trim().max(CREATOR_LIMITS.bioMax).nullable().optional(),
  cityId: id.nullable().optional(),
  languages: z
    .array(z.enum(LANGUAGE_CODES))
    .max(CREATOR_LIMITS.languagesMax)
    .transform((l) => [...new Set(l)])
    .optional(),
  avatarMediaId: id.nullable().optional(),
  coverMediaId: id.nullable().optional(),
  gender: z.enum(values(Gender)).nullable().optional(),
  /** YYYY-MM-DD, optional and never public. */
  dateOfBirth: z.iso
    .date()
    .refine((d) => d >= "1900-01-01" && new Date(d) < new Date(), "must be a past date")
    .nullable()
    .optional(),
});
export type UpdateCreatorInput = z.infer<typeof updateCreatorSchema>;

/** Self-reported audience snapshot shown in the portfolio's About section. */
export const audienceSchema = z.object({
  topCities: z
    .array(z.string().trim().min(1).max(60))
    .max(CREATOR_LIMITS.audienceCitiesMax)
    .default([]),
  /** e.g. "18–24", "25–34". */
  ageRange: z.string().trim().max(20).nullish(),
  /** Percentages; whatever is given must add up to at most 100. */
  genderSplit: z
    .object({
      female: z.number().int().min(0).max(100).optional(),
      male: z.number().int().min(0).max(100).optional(),
      other: z.number().int().min(0).max(100).optional(),
    })
    .refine(
      (g) => (g.female ?? 0) + (g.male ?? 0) + (g.other ?? 0) <= 100,
      "adds up to more than 100%",
    )
    .nullish(),
});
export type AudienceInput = z.infer<typeof audienceSchema>;

/** Portfolio hero/about fields, edited from the portfolio editor (and shown publicly). */
export const updatePortfolioProfileSchema = z
  .object({
    headline: z.string().trim().max(CREATOR_LIMITS.headlineMax).nullable().optional(),
    availability: z.enum(values(Availability)).optional(),
    /** YYYY-MM-DD; only meaningful with availability BUSY. */
    availableFrom: z.iso.date().nullable().optional(),
    workModes: z
      .array(z.enum(values(WorkMode)))
      .max(3)
      .transform((m) => [...new Set(m)])
      .optional(),
    audience: audienceSchema.nullable().optional(),
  })
  .refine((v) => v.availability !== "BUSY" || v.availableFrom !== null, {
    path: ["availableFrom"],
    message: "say when you are free again",
  });
export type UpdatePortfolioProfileInput = z.infer<typeof updatePortfolioProfileSchema>;

export const usernameQuerySchema = z.object({ u: z.string().trim().min(1).max(60) });
export const setUsernameSchema = z.object({ username: usernameSchema });
export type SetUsernameInput = z.infer<typeof setUsernameSchema>;

export const onboardingStepSchema = z.object({
  step: z.number().int().min(0).max(ONBOARDING_STEPS),
});
export type OnboardingStepInput = z.infer<typeof onboardingStepSchema>;

const handleSchema = z
  .string()
  .trim()
  .transform((h) => h.replace(/^@+/, ""))
  .pipe(
    z
      .string()
      .min(1)
      .max(60)
      .regex(/^[\w.-]+$/, "letters, digits, . _ - only"),
  );

const platformFields = {
  platform: z.enum(values(Platform)),
  handle: handleSchema,
  url: z.url({ protocol: /^https?$/ }).max(500),
  followers: z.number().int().min(0).max(2_000_000_000),
  avgViews: z.number().int().min(0).max(2_000_000_000).nullable().optional(),
  isPrimary: z.boolean().optional(),
};

export const createPlatformSchema = z
  .object(platformFields)
  .refine((p) => isPlatformUrl(p.platform, p.url), {
    path: ["url"],
    message: "URL does not match the selected platform",
  });
export type CreatePlatformInput = z.infer<typeof createPlatformSchema>;

/** Partial update; the API re-checks url ↔ platform against the stored row. */
export const updatePlatformSchema = z.object(platformFields).partial();
export type UpdatePlatformInput = z.infer<typeof updatePlatformSchema>;

export const creatorTypesSchema = z.object({ ids: uniqueIds(CREATOR_LIMITS.typesMax) });
export const creatorCategoriesSchema = z.object({ ids: uniqueIds(CREATOR_LIMITS.categoriesMax) });
export type IdsInput = z.infer<typeof creatorTypesSchema>;

export const rateSchema = z
  .object({
    deliverable: z.enum(values(Deliverable)),
    customLabel: z.string().trim().min(2).max(60).nullish(),
    pricePaise: z
      .number()
      .int()
      .min(CREATOR_LIMITS.priceMinPaise)
      .max(CREATOR_LIMITS.priceMaxPaise),
    note: z.string().trim().max(200).nullish(),
  })
  .refine((r) => r.deliverable !== "CUSTOM" || Boolean(r.customLabel), {
    path: ["customLabel"],
    message: "required for a custom deliverable",
  });

export const ratesSchema = z.object({
  rates: z
    .array(rateSchema)
    .max(CREATOR_LIMITS.ratesMax)
    .superRefine((rates, ctx) => {
      const seen = new Set<string>();
      rates.forEach((r, i) => {
        if (r.deliverable === "CUSTOM") return;
        if (seen.has(r.deliverable)) {
          ctx.addIssue({
            code: "custom",
            path: [i, "deliverable"],
            message: "each deliverable can appear once (use Custom for variants)",
          });
        }
        seen.add(r.deliverable);
      });
    }),
});
export type RatesInput = z.infer<typeof ratesSchema>;

export const createSampleSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("IMAGE"),
    mediaId: id,
    title: z.string().trim().max(100).nullish(),
  }),
  z.object({
    kind: z.literal("LINK"),
    url: z
      .url({ protocol: /^https?$/ })
      .max(500)
      .refine(
        (u) => detectPlatform(u) !== null,
        "Use an Instagram, YouTube, Facebook, Moj, Josh, LinkedIn, X or Snapchat link",
      ),
    title: z.string().trim().max(100).nullish(),
  }),
]);
export type CreateSampleInput = z.infer<typeof createSampleSchema>;

export const updateSampleSchema = z.object({ title: z.string().trim().max(100).nullable() });
export const sampleOrderSchema = z.object({
  ids: uniqueIds(CREATOR_LIMITS.samplesMax).refine((ids) => ids.length > 0, "at least one id"),
});

export const UPI_REGEX = /^[a-zA-Z0-9._-]{2,256}@[a-zA-Z][a-zA-Z0-9]{1,63}$/;
export const PAN_REGEX = /^[A-Z]{5}[0-9]{4}[A-Z]$/;
export const GSTIN_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;

export const payoutSchema = z.object({
  upiId: z.string().trim().regex(UPI_REGEX, "must look like name@bank"),
  pan: z.string().trim().toUpperCase().regex(PAN_REGEX, "must look like ABCDE1234F"),
  legalName: z.string().trim().min(2).max(100),
  gstin: z
    .string()
    .trim()
    .toUpperCase()
    .regex(GSTIN_REGEX, "must be a 15-character GSTIN")
    .nullish(),
});
export type PayoutInput = z.infer<typeof payoutSchema>;

export const verificationRequestSchema = z.object({
  screenshotMediaIds: uniqueIds(CREATOR_LIMITS.verificationScreenshotsMax).refine(
    (ids) => ids.length >= 1,
    "upload at least one screenshot",
  ),
  note: z.string().trim().max(500).nullish(),
});
export type VerificationRequestInput = z.infer<typeof verificationRequestSchema>;

// ---------- admin ----------

export const adminCreatorListQuerySchema = pageQuerySchema.extend({
  status: z.enum(values(CreatorStatus)).optional(),
  verification: z.enum(values(VerificationStatus)).optional(),
  q: z.string().trim().max(100).optional(),
});
export type AdminCreatorListQuery = z.infer<typeof adminCreatorListQuerySchema>;

export const adminVerificationActionSchema = z
  .object({
    action: z.enum(["APPROVE", "REJECT"]),
    reason: z.string().trim().max(500).nullish(),
  })
  .refine((v) => v.action !== "REJECT" || (v.reason?.length ?? 0) >= 3, {
    path: ["reason"],
    message: "a reason is required when rejecting",
  });
export type AdminVerificationActionInput = z.infer<typeof adminVerificationActionSchema>;

export const adminCreatorStatusSchema = z.object({
  status: z.enum(["ACTIVE", "SUSPENDED"]),
  reason: z.string().trim().min(3).max(500),
});
export type AdminCreatorStatusInput = z.infer<typeof adminCreatorStatusSchema>;

// ---------------------------------------------------------------------------------------------
// Profile completion
// ---------------------------------------------------------------------------------------------

export type CompletionSection =
  "basic" | "platforms" | "niche" | "rates" | "samples" | "payout" | "verification";

/** Weights add up to 100. Order = the order missing items are shown in. */
export const COMPLETION_ITEMS = [
  { key: "displayName", label: "Add your display name", section: "basic", weight: 4 },
  { key: "username", label: "Choose a username", section: "basic", weight: 4 },
  { key: "city", label: "Select your city", section: "basic", weight: 4 },
  { key: "bio", label: "Write a short bio", section: "basic", weight: 4 },
  { key: "avatar", label: "Upload a profile photo", section: "basic", weight: 4 },
  { key: "platform", label: "Add at least one social platform", section: "platforms", weight: 20 },
  { key: "types", label: "Pick what kind of creator you are", section: "niche", weight: 8 },
  { key: "categories", label: "Pick your niche", section: "niche", weight: 7 },
  { key: "rates", label: "Add your rate card", section: "rates", weight: 15 },
  { key: "samples", label: "Add at least 3 work samples", section: "samples", weight: 15 },
  { key: "payout", label: "Add payout details", section: "payout", weight: 10 },
  { key: "verified", label: "Get verified", section: "verification", weight: 5 },
] as const satisfies readonly {
  key: string;
  label: string;
  section: CompletionSection;
  weight: number;
}[];

export type CompletionKey = (typeof COMPLETION_ITEMS)[number]["key"];

export interface MissingItem {
  key: CompletionKey;
  label: string;
  section: CompletionSection;
  weight: number;
}

// ---------------------------------------------------------------------------------------------
// Response types
// ---------------------------------------------------------------------------------------------

export interface LookupItem {
  id: string;
  slug: string;
  name: string;
}

export interface CityItem extends LookupItem {
  state: string;
}

export interface LookupsResponse {
  creatorTypes: LookupItem[];
  categories: LookupItem[];
  cities: CityItem[];
  languages: { code: string; label: string }[];
  platforms: { value: Platform; label: string }[];
  deliverables: { value: Deliverable; label: string }[];
}

export interface MediaRef {
  id: string;
  status: "UPLOADING" | "PENDING" | "READY" | "FAILED";
  url: string | null;
  thumbUrl: string | null;
}

export interface CreatorPlatformView {
  id: string;
  platform: Platform;
  handle: string;
  url: string;
  followers: number;
  avgViews: number | null;
  isPrimary: boolean;
}

export interface CreatorRateView {
  id: string;
  deliverable: Deliverable;
  label: string;
  customLabel: string | null;
  pricePaise: number;
  note: string | null;
  order: number;
}

export interface WorkMetrics {
  views?: number;
  likes?: number;
  comments?: number;
}

export interface CreatorSampleView {
  id: string;
  kind: SampleKind;
  media: MediaRef | null;
  /** Thumbnail for link kinds; IMAGE kinds use `media.thumbUrl`. */
  thumbnail: MediaRef | null;
  url: string | null;
  title: string | null;
  brandName: string | null;
  platform: Platform | null;
  category: string | null;
  metrics: WorkMetrics | null;
  /** YYYY-MM-DD or null. */
  publishedAt: string | null;
  isFeatured: boolean;
  contractId: string | null;
  order: number;
}

export interface PayoutView {
  upiId: string;
  /** ABCDE****F */
  panMasked: string;
  legalName: string;
  gstin: string | null;
  updatedAt: string;
}

export interface VerificationView {
  id: string;
  status: VerificationRequestStatus;
  note: string | null;
  reviewReason: string | null;
  createdAt: string;
  reviewedAt: string | null;
  screenshots: MediaRef[];
}

export interface CreatorMe {
  id: string;
  username: string | null;
  displayName: string | null;
  bio: string | null;
  city: CityItem | null;
  languages: string[];
  headline: string | null;
  availability: Availability;
  /** YYYY-MM-DD or null. */
  availableFrom: string | null;
  workModes: WorkMode[];
  audience: AudienceInput | null;
  gender: Gender | null;
  dateOfBirth: string | null;
  avatar: MediaRef | null;
  cover: MediaRef | null;
  status: CreatorStatus;
  statusReason: string | null;
  onboardingStep: number;
  onboardingCompleted: boolean;
  verificationStatus: VerificationStatus;
  completionPercent: number;
  missingItems: MissingItem[];
  totalFollowers: number;
  platforms: CreatorPlatformView[];
  types: LookupItem[];
  categories: LookupItem[];
  rates: CreatorRateView[];
  samples: CreatorSampleView[];
  payout: PayoutView | null;
  verification: VerificationView | null;
  portfolioUrl: string | null;
  /** When the username may next be changed (null = now). */
  usernameChangeAvailableAt: string | null;
}

export interface UsernameAvailability {
  username: string;
  available: boolean;
  reason?: "INVALID" | "RESERVED" | "TAKEN";
  suggestion?: string;
}

/**
 * The full `CreatorDashboard` type (jobs-for-you, pending actions, recent messages and
 * notifications) now lives in `./dashboard`. It composes types from `jobs.ts`/`chat.ts`/
 * `notifications.ts`, which in turn import `Deliverable` etc. from this file — defining it
 * here would make that a circular import. `CreatorDashboardCore` is the subset this file can
 * describe on its own.
 */
export interface CreatorDashboardCore {
  displayName: string | null;
  username: string | null;
  completionPercent: number;
  missingItems: MissingItem[];
  verificationStatus: VerificationStatus;
  verificationReason: string | null;
  status: CreatorStatus;
  portfolioUrl: string | null;
}

/** Public profile: no phone, email, payout, date of birth or internal state. */
export interface PublicCreatorProfile {
  username: string;
  displayName: string;
  bio: string | null;
  avatarUrl: string | null;
  coverUrl: string | null;
  city: { name: string; state: string } | null;
  headline: string | null;
  availability: Availability;
  availableFrom: string | null;
  workModes: WorkMode[];
  audience: AudienceInput | null;
  languages: { code: string; label: string }[];
  types: { slug: string; name: string }[];
  categories: { slug: string; name: string }[];
  platforms: {
    platform: Platform;
    handle: string;
    url: string;
    followers: number;
    isPrimary: boolean;
  }[];
  totalFollowers: number;
  rates: { deliverable: Deliverable; label: string; pricePaise: number; note: string | null }[];
  /** Kept for older clients; the portfolio page uses `work`. */
  samples: {
    kind: SampleKind;
    imageUrl: string | null;
    thumbUrl: string | null;
    url: string | null;
    title: string | null;
    platform: Platform | null;
  }[];
  isVerified: boolean;
  portfolioUrl: string;
  updatedAt: string;

  // ---- portfolio (T10) ----
  /**
   * The only identifier on the public page: what a business passes to invite this
   * creator to a job. It is the profile cuid, which already appears in media URL paths.
   */
  inviteId: string;
  /** Visible sections in the creator's saved order. The page renders exactly these. */
  sections: PublicPortfolioSectionKey[];
  settings: { showFollowerCounts: boolean; themeAccent: string };
  stats: {
    totalFollowers: number;
    projectsCompleted: number;
    clients: number;
    connections: number;
    rating: { average: number; count: number } | null;
  };
  work: PublicWorkItem[];
  experience: PublicExperience[];
  training: PublicTraining[];
  /** Rates grouped by platform, in rate-card order. */
  rateGroups: { platform: Platform | "OTHER"; label: string; rates: PublicRate[] }[];
  reviews: PublicReview[];
  connectionsPreview: PublicConnection[];
  /** How the current viewer relates to this creator. */
  viewer: PublicViewerState;
}

export type PublicPortfolioSectionKey =
  "about" | "social" | "work" | "experience" | "training" | "rates" | "reviews" | "connections";

export interface PublicRate {
  deliverable: Deliverable;
  label: string;
  pricePaise: number;
  note: string | null;
}

/** No database id on purpose: the public page keys items by their position. */
export interface PublicWorkItem {
  kind: SampleKind;
  title: string | null;
  /** Null when the creator hides client names. */
  brandName: string | null;
  platform: Platform | null;
  category: string | null;
  imageUrl: string | null;
  thumbUrl: string | null;
  url: string | null;
  metrics: WorkMetrics | null;
  publishedAt: string | null;
  isFeatured: boolean;
}

export interface PublicExperience {
  title: string;
  organisation: string;
  type: string;
  startDate: string;
  endDate: string | null;
  isCurrent: boolean;
  location: string | null;
  description: string | null;
  logoUrl: string | null;
}

export interface PublicTraining {
  name: string;
  institute: string;
  year: number;
  credentialUrl: string | null;
  certificateThumbUrl: string | null;
}

export interface PublicReview {
  rating: number;
  text: string | null;
  clientName: string;
  clientLogoUrl: string | null;
  /** The business's public page (`/b/[slug]`) when it has a live one. */
  clientSlug: string | null;
  jobTitle: string;
  createdAt: string;
}

export interface PublicConnection {
  name: string;
  avatarUrl: string | null;
  /** Creator username (link target) or null for a business. */
  username: string | null;
  /** A business connection's public page slug, when it has a live one. */
  businessSlug: string | null;
}

export interface PublicViewerState {
  isSelf: boolean;
  /** Logged-out viewers get "anonymous". */
  role: "anonymous" | "creator" | "business" | "admin";
  connectionStatus: "none" | "pending" | "accepted" | "blocked";
  canMessage: boolean;
}

/** Public directory card. Deliberately excludes private account and payout fields. */
export interface PublicCreatorListItem {
  username: string;
  displayName: string;
  bio: string | null;
  avatarUrl: string | null;
  coverUrl: string | null;
  city: string | null;
  types: string[];
  categories: string[];
  totalFollowers: number;
  platforms: Platform[];
  startingPricePaise: number | null;
  isVerified: boolean;
}

export const publicCreatorListQuerySchema = pageQuerySchema.extend({
  q: z.string().trim().max(100).optional(),
  city: z.string().trim().max(80).optional(),
  sort: z.enum(["popular", "newest"]).default("popular"),
});
export type PublicCreatorListQuery = z.infer<typeof publicCreatorListQuerySchema>;

export interface AdminCreatorListItem {
  id: string;
  userId: string;
  username: string | null;
  displayName: string | null;
  phone: string;
  avatarUrl: string | null;
  city: string | null;
  totalFollowers: number;
  verificationStatus: VerificationStatus;
  status: CreatorStatus;
  completionPercent: number;
  createdAt: string;
}

export interface AdminCreatorDetail extends AdminCreatorListItem {
  profile: CreatorMe;
  verificationRequests: (VerificationView & {
    screenshotUrls: string[];
    reviewedBy: string | null;
  })[];
}
