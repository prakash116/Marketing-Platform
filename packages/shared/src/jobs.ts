import { z } from "zod";

import { type CursorMeta } from "./api";
import { Deliverable } from "./creator";
import { cuidSchema, cursorQuerySchema, enumValues } from "./schemas";
import { trimChar } from "./slug";

// ---------------------------------------------------------------------------------------------
// Enums (values must match the Prisma enums; apps/api has a test for that)
// ---------------------------------------------------------------------------------------------

export const JobStatus = {
  DRAFT: "DRAFT",
  OPEN: "OPEN",
  IN_PROGRESS: "IN_PROGRESS",
  COMPLETED: "COMPLETED",
  CLOSED: "CLOSED",
  CANCELLED: "CANCELLED",
} as const;
export type JobStatus = (typeof JobStatus)[keyof typeof JobStatus];

export const ApplicationStatus = {
  APPLIED: "APPLIED",
  SHORTLISTED: "SHORTLISTED",
  HIRED: "HIRED",
  REJECTED: "REJECTED",
  WITHDRAWN: "WITHDRAWN",
} as const;
export type ApplicationStatus = (typeof ApplicationStatus)[keyof typeof ApplicationStatus];

export const InviteStatus = {
  PENDING: "PENDING",
  ACCEPTED: "ACCEPTED",
  DECLINED: "DECLINED",
  EXPIRED: "EXPIRED",
} as const;
export type InviteStatus = (typeof InviteStatus)[keyof typeof InviteStatus];

/**
 * Declaration order doubles as the timeline order shown in the UI (Hired -> Payment
 * confirmed -> Work submitted -> Approved -> Paid), except for the two side branches
 * (REVISION_REQUESTED loops back to ACTIVE; DISPUTED is resolved by an admin into ACTIVE, APPROVED
 * or REFUNDED; CANCELLED and REFUNDED end the contract).
 */
export const ContractStatus = {
  AWAITING_PAYMENT: "AWAITING_PAYMENT",
  PAYMENT_SUBMITTED: "PAYMENT_SUBMITTED",
  ACTIVE: "ACTIVE",
  DELIVERED: "DELIVERED",
  REVISION_REQUESTED: "REVISION_REQUESTED",
  APPROVED: "APPROVED",
  PAYOUT_PENDING: "PAYOUT_PENDING",
  PAID_OUT: "PAID_OUT",
  DISPUTED: "DISPUTED",
  CANCELLED: "CANCELLED",
  REFUNDED: "REFUNDED",
} as const;
export type ContractStatus = (typeof ContractStatus)[keyof typeof ContractStatus];

export const DeliveryStatus = {
  SUBMITTED: "SUBMITTED",
  APPROVED: "APPROVED",
  REVISION_REQUESTED: "REVISION_REQUESTED",
} as const;
export type DeliveryStatus = (typeof DeliveryStatus)[keyof typeof DeliveryStatus];

/**
 * Valid forward transitions for `Contract.status`. Enforced server-side
 * (`contract-state.ts`); exported so the frontend can decide which actions to
 * show without guessing, and so a unit test can assert every edge here is
 * actually reachable by some service method.
 */
export const CONTRACT_TRANSITIONS: Record<ContractStatus, readonly ContractStatus[]> = {
  AWAITING_PAYMENT: [ContractStatus.PAYMENT_SUBMITTED, ContractStatus.CANCELLED],
  PAYMENT_SUBMITTED: [ContractStatus.ACTIVE, ContractStatus.AWAITING_PAYMENT],
  ACTIVE: [ContractStatus.DELIVERED, ContractStatus.DISPUTED, ContractStatus.CANCELLED],
  DELIVERED: [ContractStatus.APPROVED, ContractStatus.REVISION_REQUESTED, ContractStatus.DISPUTED],
  REVISION_REQUESTED: [ContractStatus.DELIVERED, ContractStatus.DISPUTED],
  APPROVED: [ContractStatus.PAYOUT_PENDING],
  PAYOUT_PENDING: [ContractStatus.PAID_OUT],
  PAID_OUT: [],
  // Resolved by an admin (AdminDisputesService): resume the work, release it for payout, or
  // refund the business what it paid.
  DISPUTED: [ContractStatus.ACTIVE, ContractStatus.APPROVED, ContractStatus.REFUNDED],
  CANCELLED: [],
  REFUNDED: [],
};

export const JOB_LIMITS = {
  titleMax: 120,
  descriptionMax: 4000,
  messageMax: 1000,
  maxRevisions: 2,
  deliveryLinksMax: 10,
  deliveryMediaMax: 10,
  referenceMediaMax: 5,
  budgetMinPaise: 100,
  /** ₹10 lakh, in paise — a generous ceiling for a single creator job. */
  budgetMaxPaise: 1_000_000_00,
} as const;

// ---------------------------------------------------------------------------------------------
// Business: create / list a job
// ---------------------------------------------------------------------------------------------

const jobFieldsSchema = z.object({
  title: z.string().trim().min(3).max(JOB_LIMITS.titleMax),
  description: z.string().trim().min(10).max(JOB_LIMITS.descriptionMax),
  deliverables: z
    .array(z.enum(enumValues(Deliverable)))
    .min(1)
    .max(10),
  creatorTypeIds: z.array(cuidSchema).max(10).default([]),
  categoryIds: z.array(cuidSchema).max(10).default([]),
  /** Omitted or null = remote/any city. */
  cityId: cuidSchema.nullable().optional(),
  budgetMinPaise: z.number().int().min(JOB_LIMITS.budgetMinPaise).max(JOB_LIMITS.budgetMaxPaise),
  budgetMaxPaise: z.number().int().min(JOB_LIMITS.budgetMinPaise).max(JOB_LIMITS.budgetMaxPaise),
  creatorsNeeded: z.number().int().min(1).max(50).default(1),
  applyBy: z.coerce.date(),
  deliverBy: z.coerce.date(),
  /** Brief/moodboard images uploaded with the SAMPLE media purpose. */
  referenceMediaIds: z.array(cuidSchema).max(JOB_LIMITS.referenceMediaMax).default([]),
});

const budgetOrdered = (v: { budgetMinPaise?: number; budgetMaxPaise?: number }) =>
  v.budgetMinPaise === undefined ||
  v.budgetMaxPaise === undefined ||
  v.budgetMinPaise <= v.budgetMaxPaise;
const datesOrdered = (v: { applyBy?: Date; deliverBy?: Date }) =>
  v.applyBy === undefined ||
  v.deliverBy === undefined ||
  v.applyBy.getTime() < v.deliverBy.getTime();

export const createJobSchema = jobFieldsSchema
  .extend({
    /** True saves the job as a DRAFT instead of publishing it. */
    saveAsDraft: z.boolean().default(false),
  })
  .refine(budgetOrdered, {
    message: "budgetMinPaise must be <= budgetMaxPaise",
    path: ["budgetMaxPaise"],
  })
  .refine(datesOrdered, {
    message: "applyBy must be before deliverBy",
    path: ["deliverBy"],
  });
export type CreateJobInput = z.infer<typeof createJobSchema>;

/** Editing is allowed only while the job has no hires; partial, same cross-field rules. */
export const updateJobSchema = jobFieldsSchema
  .partial()
  .refine(budgetOrdered, {
    message: "budgetMinPaise must be <= budgetMaxPaise",
    path: ["budgetMaxPaise"],
  })
  .refine(datesOrdered, {
    message: "applyBy must be before deliverBy",
    path: ["deliverBy"],
  });
export type UpdateJobInput = z.infer<typeof updateJobSchema>;

export const APPLICANT_SORTS = [
  "newest",
  "quote_low",
  "quote_high",
  "followers",
  "rating",
] as const;
export type ApplicantSort = (typeof APPLICANT_SORTS)[number];

export const applicantListQuerySchema = cursorQuerySchema.extend({
  sort: z.enum(APPLICANT_SORTS).default("newest"),
  status: z.enum(enumValues(ApplicationStatus)).optional(),
});
export type ApplicantListQuery = z.infer<typeof applicantListQuerySchema>;

export const JOB_SORT = { NEWEST: "newest", BUDGET: "budget" } as const;
export type JobSort = (typeof JOB_SORT)[keyof typeof JOB_SORT];

/** `GET /jobs` filters. Creator-facing: only ever returns OPEN jobs server-side. */
export const jobListQuerySchema = cursorQuerySchema.extend({
  q: z.string().trim().min(1).max(100).optional(),
  cityId: cuidSchema.optional(),
  categoryId: cuidSchema.optional(),
  creatorTypeId: cuidSchema.optional(),
  deliverable: z.enum(enumValues(Deliverable)).optional(),
  minBudget: z.coerce.number().int().min(0).optional(),
  sort: z.enum(enumValues(JOB_SORT)).default(JOB_SORT.NEWEST),
});
export type JobListQuery = z.infer<typeof jobListQuerySchema>;

/** The business job list tabs and the statuses each one shows. */
export const BUSINESS_JOB_TABS = ["open", "draft", "closed"] as const;
export type BusinessJobTab = (typeof BUSINESS_JOB_TABS)[number];
export const BUSINESS_JOB_TAB_STATUSES: Record<BusinessJobTab, JobStatus[]> = {
  /** Live: taking applications, or fully hired with work under way. */
  open: [JobStatus.OPEN, JobStatus.IN_PROGRESS],
  draft: [JobStatus.DRAFT],
  closed: [JobStatus.CLOSED, JobStatus.COMPLETED, JobStatus.CANCELLED],
};

/** GET /business/jobs/counts */
export type BusinessJobCounts = Record<BusinessJobTab, number>;

export const businessJobListQuerySchema = cursorQuerySchema.extend({
  status: z.enum(enumValues(JobStatus)).optional(),
  /** A whole tab (ignored when `status` is given). */
  tab: z.enum(BUSINESS_JOB_TABS).optional(),
});
export type BusinessJobListQuery = z.infer<typeof businessJobListQuerySchema>;

export const contractListQuerySchema = cursorQuerySchema.extend({
  status: z.enum(enumValues(ContractStatus)).optional(),
});
export type ContractListQuery = z.infer<typeof contractListQuerySchema>;

// ---------------------------------------------------------------------------------------------
// Creator: apply / withdraw
// ---------------------------------------------------------------------------------------------

export const applyToJobSchema = z.object({
  message: z.string().trim().min(1).max(JOB_LIMITS.messageMax),
  quotePaise: z.number().int().min(JOB_LIMITS.budgetMinPaise).max(JOB_LIMITS.budgetMaxPaise),
});
export type ApplyToJobInput = z.infer<typeof applyToJobSchema>;

export const applicationListQuerySchema = cursorQuerySchema.extend({
  status: z.enum(enumValues(ApplicationStatus)).optional(),
});
export type ApplicationListQuery = z.infer<typeof applicationListQuerySchema>;

// ---------------------------------------------------------------------------------------------
// Invites
// ---------------------------------------------------------------------------------------------

export const inviteCreatorSchema = z.object({
  creatorId: cuidSchema,
  message: z.string().trim().max(JOB_LIMITS.messageMax).optional(),
});
export type InviteCreatorInput = z.infer<typeof inviteCreatorSchema>;

export const JOB_BULK_INVITE_MAX = 100;

/** POST /business/jobs/:id/invites/bulk - invite many creators (e.g. a shortlist) at once. */
export const bulkInviteSchema = z.object({
  creatorIds: z
    .array(cuidSchema)
    .min(1)
    .max(JOB_BULK_INVITE_MAX)
    .transform((ids) => [...new Set(ids)]),
  message: z.string().trim().max(JOB_LIMITS.messageMax).optional(),
});
export type BulkInviteInput = z.infer<typeof bulkInviteSchema>;

/** Creator ids by outcome; every requested id lands in exactly one list. */
export interface BulkInviteResult {
  invited: string[];
  /** A pending invite to this job already existed; left as is (no repeat notification). */
  alreadyInvited: string[];
  /** Already applied to this job (not withdrawn); no invite needed. */
  alreadyApplied: string[];
  /** Unknown or inactive creator. */
  notFound: string[];
}

// ---------------------------------------------------------------------------------------------
// Business: review applicants / hire
// ---------------------------------------------------------------------------------------------

export const ApplicantAction = {
  SHORTLIST: "SHORTLIST",
  REJECT: "REJECT",
  HIRE: "HIRE",
} as const;
export type ApplicantAction = (typeof ApplicantAction)[keyof typeof ApplicantAction];

export const applicantActionSchema = z.object({
  action: z.enum(enumValues(ApplicantAction)),
});
export type ApplicantActionInput = z.infer<typeof applicantActionSchema>;

// ---------------------------------------------------------------------------------------------
// Deliveries
// ---------------------------------------------------------------------------------------------

export const submitDeliverySchema = z.object({
  links: z.array(z.url()).max(JOB_LIMITS.deliveryLinksMax).default([]),
  mediaIds: z.array(cuidSchema).max(JOB_LIMITS.deliveryMediaMax).default([]),
  note: z.string().trim().max(2000).optional(),
});
export type SubmitDeliveryInput = z.infer<typeof submitDeliverySchema>;

export const ReviewAction = { APPROVE: "APPROVE", REQUEST_REVISION: "REQUEST_REVISION" } as const;
export type ReviewAction = (typeof ReviewAction)[keyof typeof ReviewAction];

export const reviewDeliverySchema = z
  .object({
    action: z.enum(enumValues(ReviewAction)),
    feedback: z.string().trim().max(2000).optional(),
  })
  .refine((v) => v.action !== ReviewAction.REQUEST_REVISION || Boolean(v.feedback), {
    message: "feedback is required when requesting a revision",
    path: ["feedback"],
  });
export type ReviewDeliveryInput = z.infer<typeof reviewDeliverySchema>;

// ---------------------------------------------------------------------------------------------
// View / response types
// ---------------------------------------------------------------------------------------------

export interface JobCityView {
  id: string;
  name: string;
  state: string;
}

export interface JobBusinessView {
  id: string;
  businessName: string | null;
  logoUrl: string | null;
  /** Public page `/b/[slug]`; null until the business picks a slug. */
  slug: string | null;
}

/** Card shown in "Find jobs" / "Jobs for you" lists. */
export interface JobListItem {
  id: string;
  title: string;
  business: JobBusinessView;
  city: JobCityView | null;
  deliverables: Deliverable[];
  budgetMinPaise: number;
  budgetMaxPaise: number;
  applyBy: string;
  createdAt: string;
}

export interface JobDetail extends JobListItem {
  description: string;
  /** Brief/moodboard files (business + applicants see them). */
  referenceFiles: { id: string; url: string | null; thumbUrl: string | null }[];
  creatorsNeeded: number;
  deliverBy: string;
  status: JobStatus;
  /** Present only when the caller is a creator with an existing application. */
  myApplication: MyApplicationView | null;
}

export interface MyApplicationView {
  id: string;
  jobId: string;
  message: string;
  quotePaise: number;
  status: ApplicationStatus;
  createdAt: string;
}

/** Row in the business's "applicants for this job" list. */
export interface ApplicantView {
  applicationId: string;
  creator: {
    id: string;
    username: string | null;
    displayName: string | null;
    avatarUrl: string | null;
    totalFollowers: number;
    isVerified: boolean;
    rating: { average: number; count: number } | null;
  };
  message: string;
  quotePaise: number;
  status: ApplicationStatus;
  createdAt: string;
}

export interface InviteView {
  id: string;
  job: Pick<JobListItem, "id" | "title" | "business">;
  message: string | null;
  status: InviteStatus;
  createdAt: string;
}

export interface ContractTimelineEntry {
  status: ContractStatus;
  at: string;
}

export interface ContractView {
  id: string;
  /** Null when the contract came from a direct offer. */
  job: Pick<JobListItem, "id" | "title"> | null;
  offerId: string | null;
  /** Job title, offer title, or "Direct offer". */
  title: string;
  creator: {
    id: string;
    username: string | null;
    displayName: string | null;
    avatarUrl: string | null;
    isVerified: boolean;
  };
  business: JobBusinessView;
  /** The job description or the offer brief. */
  brief: string | null;
  deliverables: Deliverable[];
  agreedPaise: number;
  status: ContractStatus;
  deliverBy: string;
  revisionCount: number;
  timeline: ContractTimelineEntry[];
  /** Newest first — what the creator submitted and (once reviewed) the business's feedback. */
  deliveries: DeliveryView[];
  /** Creator progress notes, newest first (T24). */
  updates: ContractUpdateView[];
  /** The latest dispute, if one was raised. */
  dispute: ContractDisputeView | null;
  /** The chat for this pair (job thread or direct), when one exists. */
  conversationId: string | null;
  createdAt: string;
}

/** An image attached to a delivery or a progress update (public CDN URLs; null while processing). */
export interface ContractMediaView {
  id: string;
  url: string | null;
  thumbUrl: string | null;
}

export interface ContractUpdateView {
  id: string;
  note: string;
  media: ContractMediaView[];
  createdAt: string;
}

/**
 * How an admin closed a dispute. RESUME puts the work back in progress, RELEASE approves it so
 * the creator is paid out, REFUND returns the business what it paid (recorded with the UTR of
 * the transfer back).
 */
export const DisputeResolution = {
  RESUME: "RESUME",
  RELEASE: "RELEASE",
  REFUND: "REFUND",
} as const;
export type DisputeResolution = (typeof DisputeResolution)[keyof typeof DisputeResolution];

export interface ContractDisputeView {
  reason: string;
  status: "OPEN" | "RESOLVED";
  /** Which side raised it. */
  raisedBy: "BUSINESS" | "CREATOR";
  createdAt: string;
  /** Set once an admin has decided; the note is shown to both sides. */
  resolution: DisputeResolution | null;
  resolutionNote: string | null;
  resolvedAt: string | null;
}

export const CONTRACT_UPDATE_LIMITS = { noteMax: 1000, mediaMax: 4 } as const;

/** Creator posts a progress note while working (ACTIVE or REVISION_REQUESTED). */
export const postContractUpdateSchema = z.object({
  note: z.string().trim().min(2).max(CONTRACT_UPDATE_LIMITS.noteMax),
  mediaIds: z.array(cuidSchema).max(CONTRACT_UPDATE_LIMITS.mediaMax).default([]),
});
export type PostContractUpdateInput = z.infer<typeof postContractUpdateSchema>;

export interface DeliveryView {
  id: string;
  contractId: string;
  links: string[];
  mediaIds: string[];
  /** The images behind mediaIds, for previews. */
  media: ContractMediaView[];
  note: string | null;
  status: DeliveryStatus;
  feedback: string | null;
  createdAt: string;
}

// ---------------------------------------------------------------------------------------------
// Business: contracts list / revision / dispute (T8)
// ---------------------------------------------------------------------------------------------

/** Business contracts list tabs (T24). */
export const BUSINESS_CONTRACT_TABS = [
  "all",
  "payment",
  "in_progress",
  "review",
  "completed",
  "closed",
] as const;
export type BusinessContractTab = (typeof BUSINESS_CONTRACT_TABS)[number];
export const BUSINESS_CONTRACT_TAB_STATUSES: Record<BusinessContractTab, ContractStatus[]> = {
  all: Object.values(ContractStatus),
  payment: [ContractStatus.AWAITING_PAYMENT, ContractStatus.PAYMENT_SUBMITTED],
  in_progress: [ContractStatus.ACTIVE, ContractStatus.REVISION_REQUESTED],
  review: [ContractStatus.DELIVERED],
  completed: [ContractStatus.APPROVED, ContractStatus.PAYOUT_PENDING, ContractStatus.PAID_OUT],
  closed: [ContractStatus.CANCELLED, ContractStatus.DISPUTED, ContractStatus.REFUNDED],
};

export const businessContractListQuerySchema = cursorQuerySchema.extend({
  status: z.enum(enumValues(ContractStatus)).optional(),
  tab: z.enum(BUSINESS_CONTRACT_TABS).optional(),
  creatorId: cuidSchema.optional(),
});

/** GET /businesses/me/contracts/summary: tab counts (for the creator filter in use) + creators. */
export interface BusinessContractSummary {
  counts: Record<BusinessContractTab, number>;
  /** Everyone I have a contract with, for the creator filter. */
  creators: { id: string; name: string }[];
}
export type BusinessContractListQuery = z.infer<typeof businessContractListQuerySchema>;

/** Unlike the combined review action, a standalone revision request requires feedback. */
export const requestRevisionSchema = z.object({
  feedback: z.string().trim().min(5).max(JOB_LIMITS.messageMax),
});
export type RequestRevisionInput = z.infer<typeof requestRevisionSchema>;

export const raiseDisputeSchema = z.object({
  reason: z.string().trim().min(10).max(1000),
  mediaIds: z.array(cuidSchema).max(5).default([]),
});
export type RaiseDisputeInput = z.infer<typeof raiseDisputeSchema>;

// ---------------------------------------------------------------------------------------------
// Admin: dispute resolution
// ---------------------------------------------------------------------------------------------

const UTR_REGEX = /^[A-Za-z0-9]{6,30}$/;

/** A REFUND needs the UTR of the transfer back to the business; the other outcomes move no money. */
export const resolveDisputeSchema = z
  .object({
    resolution: z.enum(enumValues(DisputeResolution)),
    /** Written reason, shown to both sides. */
    note: z.string().trim().min(10).max(1000),
    refundUtr: z
      .string()
      .trim()
      .regex(UTR_REGEX, "must be a valid UTR / transaction reference")
      .optional(),
  })
  .refine((v) => v.resolution !== DisputeResolution.REFUND || Boolean(v.refundUtr), {
    message: "refundUtr is required for a refund",
    path: ["refundUtr"],
  });
export type ResolveDisputeInput = z.infer<typeof resolveDisputeSchema>;

/** One open dispute in the admin queue, with what the admin needs to decide it. */
export interface AdminDisputeItem {
  id: string;
  contractId: string;
  title: string;
  reason: string;
  raisedBy: "BUSINESS" | "CREATOR";
  /** Evidence the raiser attached (public CDN URLs; null while processing). */
  evidence: ContractMediaView[];
  creatorName: string;
  businessName: string;
  agreedPaise: number;
  /** What the business actually paid (agreed + fee + GST), i.e. what a REFUND returns. */
  paidPaise: number | null;
  /** The status the contract was in when the dispute was raised, from the audit trail. */
  statusBefore: ContractStatus | null;
  deliveries: number;
  createdAt: string;
}

// ---------------------------------------------------------------------------------------------
// T16a: public jobs board
// ---------------------------------------------------------------------------------------------

export const PUBLIC_JOB_SORTS = ["newest", "budget_high", "apply_by"] as const;
export type PublicJobSort = (typeof PUBLIC_JOB_SORTS)[number];
export const POSTED_WITHIN = ["24h", "7d", "30d"] as const;
export type PostedWithin = (typeof POSTED_WITHIN)[number];

export const publicJobListQuerySchema = cursorQuerySchema
  .extend({
    q: z.string().trim().min(1).max(100).optional(),
    cityId: cuidSchema.optional(),
    /** Jobs with no city (work from anywhere). */
    remote: z
      .enum(["true", "false"])
      .transform((v) => v === "true")
      .optional(),
    categoryId: cuidSchema.optional(),
    creatorTypeId: cuidSchema.optional(),
    deliverable: z.enum(enumValues(Deliverable)).optional(),
    budgetMin: z.coerce.number().int().min(0).optional(),
    budgetMax: z.coerce.number().int().min(0).optional(),
    postedWithin: z.enum(POSTED_WITHIN).optional(),
    sort: z.enum(PUBLIC_JOB_SORTS).default("newest"),
  })
  .strip();
export type PublicJobListQuery = z.infer<typeof publicJobListQuerySchema>;

/** URL slug for SEO: `<id>-<title-slug>`. The id is a cuid and never contains a hyphen. */
export function jobSlug(id: string, title: string): string {
  const collapsed = title
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-");
  const titleSlug = trimChar(trimChar(collapsed, "-").slice(0, 60), "-");
  return titleSlug ? `${id}-${titleSlug}` : id;
}

/** Accepts a bare id or an `<id>-<title-slug>` URL segment. */
export function jobIdFromSlug(slugOrId: string): string {
  return slugOrId.split("-")[0] ?? slugOrId;
}

export interface PublicJobBusinessCard {
  name: string;
  slug: string | null;
  logoUrl: string | null;
  isVerified: boolean;
  city: string | null;
  rating: { average: number; count: number } | null;
}

export interface PublicJobCard {
  id: string;
  slug: string;
  title: string;
  business: PublicJobBusinessCard;
  city: JobCityView | null;
  deliverables: Deliverable[];
  /** Creator type names the business is looking for (empty = any). */
  creatorTypes: string[];
  budgetMinPaise: number;
  budgetMaxPaise: number;
  applyBy: string;
  createdAt: string;
}

/** Cursor meta plus the number of jobs matching the filters (for "24 jobs"). */
export type PublicJobListMeta = CursorMeta & { total: number };

export interface PublicJobViewer {
  isOwner: boolean;
  canApply: boolean;
  alreadyApplied: boolean;
  /** The signed-in creator bookmarked this job. */
  saved: boolean;
}

/** Brief / moodboard file on the public job page (public media only). */
export interface PublicJobReferenceFile {
  id: string;
  url: string;
  thumbUrl: string | null;
}

export interface PublicJobDetail extends PublicJobCard {
  description: string;
  creatorsNeeded: number;
  deliverBy: string;
  categories: string[];
  referenceFiles: PublicJobReferenceFile[];
  viewer: PublicJobViewer;
}

/** A row in the creator’s Saved jobs: the public card plus where the job stands now. */
export type SavedJobItem = PublicJobCard & {
  /** Saved jobs can close or expire after saving; the list still shows them. */
  status: JobStatus;
  savedAt: string;
};

/** Jobs posted within this window carry a "New" badge in creator lists. */
export const NEW_JOB_WINDOW_MS = 48 * 60 * 60 * 1000;

export function isNewJob(createdAt: string, now = Date.now()): boolean {
  return now - new Date(createdAt).getTime() < NEW_JOB_WINDOW_MS;
}

/** Most jobs a "Similar jobs" strip shows. */
export const SIMILAR_JOBS_LIMIT = 4;

// ---------------------------------------------------------------------------------------------
// T16c: per-job stats for the business
// ---------------------------------------------------------------------------------------------

export interface JobStats {
  /** Unique viewers per day, summed over the job's life (the owner's own views excluded). */
  views: number;
  /** Applications that were not withdrawn. */
  applications: number;
  shortlisted: number;
  hired: number;
}

/** A row in the business's own job list. */
export type BusinessJobListItem = JobListItem & {
  applicantCount: number;
  status: JobStatus;
  stats: JobStats;
};

/** The business's own job page. */
export type BusinessJobDetail = JobDetail & {
  stats: JobStats;
  /** For editing in the job wizard. */
  creatorTypeIds: string[];
  categoryIds: string[];
};
