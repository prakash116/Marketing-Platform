import { z } from "zod";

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

/** `{ ids }` in the new order; must list every item exactly once. */
export const reorderSchema = z.object({
  ids: z
    .array(id)
    .min(1)
    .max(50)
    .refine((ids) => new Set(ids).size === ids.length, "ids must be unique"),
});
export type ReorderInput = z.infer<typeof reorderSchema>;
