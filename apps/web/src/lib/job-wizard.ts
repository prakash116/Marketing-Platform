import {
  JOB_LIMITS,
  toISTDateString,
  type BusinessJobDetail,
  type CreateJobInput,
  type Deliverable,
} from "@aurevia/shared";

/**
 * The job wizard's form state and its pure rules: per-step validation, the API payload and
 * prefill from an existing job. Money is typed in whole rupees; dates are IST calendar days
 * (a deadline means the end of that day in India).
 */
export interface JobWizardValues {
  title: string;
  description: string;
  categoryIds: string[];
  /** null = remote / any city. */
  cityId: string | null;
  deliverables: Deliverable[];
  creatorTypeIds: string[];
  creatorsNeeded: number;
  /** Whole rupees, as typed. */
  budgetMin: string;
  budgetMax: string;
  /** `YYYY-MM-DD` (IST). */
  applyBy: string;
  deliverBy: string;
  referenceFiles: { id: string; url: string | null }[];
}

export const JOB_WIZARD_STEPS = ["basics", "deliverables", "budget", "files", "review"] as const;
export type JobWizardStep = (typeof JOB_WIZARD_STEPS)[number];

export type JobWizardError =
  | "titleShort"
  | "descriptionShort"
  | "deliverablesRequired"
  | "creatorsNeededRange"
  | "budgetRequired"
  | "budgetRange"
  | "budgetOrder"
  | "dateRequired"
  | "applyByPast"
  | "deliverAfterApply";

export type JobWizardErrors = Partial<Record<keyof JobWizardValues, JobWizardError>>;

export const MAX_CATEGORIES = 3;

export function emptyJobWizard(): JobWizardValues {
  return {
    title: "",
    description: "",
    categoryIds: [],
    cityId: null,
    deliverables: [],
    creatorTypeIds: [],
    creatorsNeeded: 1,
    budgetMin: "",
    budgetMax: "",
    applyBy: "",
    deliverBy: "",
    referenceFiles: [],
  };
}

/** Prefill for editing or reviewing an existing job. */
export function jobWizardFromDetail(job: BusinessJobDetail): JobWizardValues {
  return {
    title: job.title,
    description: job.description,
    categoryIds: job.categoryIds,
    cityId: job.city?.id ?? null,
    deliverables: job.deliverables,
    creatorTypeIds: job.creatorTypeIds,
    creatorsNeeded: job.creatorsNeeded,
    budgetMin: String(Math.round(job.budgetMinPaise / 100)),
    budgetMax: String(Math.round(job.budgetMaxPaise / 100)),
    applyBy: toISTDateString(job.applyBy),
    deliverBy: toISTDateString(job.deliverBy),
    referenceFiles: job.referenceFiles.map((f) => ({ id: f.id, url: f.thumbUrl ?? f.url })),
  };
}

/** 23:59:59 IST on that calendar day, as an ISO instant. */
export function endOfIstDay(day: string): string {
  return new Date(`${day}T23:59:59.000+05:30`).toISOString();
}

/** "12,000" / "₹12000" → 12000; null unless whole rupees. */
export function rupees(value: string): number | null {
  const digits = value.replace(/[,\s₹]/g, "");
  if (!/^\d{1,9}$/.test(digits)) return null;
  return Number(digits);
}

export function validateJobStep(
  step: JobWizardStep,
  v: JobWizardValues,
  today: string = toISTDateString(new Date()),
): JobWizardErrors {
  const errors: JobWizardErrors = {};
  if (step === "basics") {
    if (v.title.trim().length < 3) errors.title = "titleShort";
    if (v.description.trim().length < 10) errors.description = "descriptionShort";
  }
  if (step === "deliverables") {
    if (!v.deliverables.length) errors.deliverables = "deliverablesRequired";
    if (!Number.isInteger(v.creatorsNeeded) || v.creatorsNeeded < 1 || v.creatorsNeeded > 50)
      errors.creatorsNeeded = "creatorsNeededRange";
  }
  if (step === "budget") {
    const min = rupees(v.budgetMin);
    const max = rupees(v.budgetMax);
    const maxRupees = JOB_LIMITS.budgetMaxPaise / 100;
    const minRupees = JOB_LIMITS.budgetMinPaise / 100;
    if (min === null) errors.budgetMin = "budgetRequired";
    else if (min < minRupees || min > maxRupees) errors.budgetMin = "budgetRange";
    if (max === null) errors.budgetMax = "budgetRequired";
    else if (max < minRupees || max > maxRupees) errors.budgetMax = "budgetRange";
    if (min !== null && max !== null && !errors.budgetMin && !errors.budgetMax && min > max)
      errors.budgetMax = "budgetOrder";
    if (!v.applyBy) errors.applyBy = "dateRequired";
    else if (v.applyBy < today) errors.applyBy = "applyByPast";
    if (!v.deliverBy) errors.deliverBy = "dateRequired";
    else if (v.applyBy && v.deliverBy <= v.applyBy) errors.deliverBy = "deliverAfterApply";
  }
  return errors;
}

/** The first step with an error, or null when every step is valid. */
export function firstInvalidStep(v: JobWizardValues, today?: string): JobWizardStep | null {
  return JOB_WIZARD_STEPS.find((s) => Object.keys(validateJobStep(s, v, today)).length) ?? null;
}

/** The create/update payload (without `saveAsDraft`). Assumes the steps validated. */
export function toJobInput(v: JobWizardValues): Omit<CreateJobInput, "saveAsDraft"> {
  return {
    title: v.title.trim(),
    description: v.description.trim(),
    categoryIds: v.categoryIds,
    cityId: v.cityId,
    deliverables: v.deliverables,
    creatorTypeIds: v.creatorTypeIds,
    creatorsNeeded: v.creatorsNeeded,
    budgetMinPaise: (rupees(v.budgetMin) ?? 0) * 100,
    budgetMaxPaise: (rupees(v.budgetMax) ?? 0) * 100,
    applyBy: new Date(endOfIstDay(v.applyBy)),
    deliverBy: new Date(endOfIstDay(v.deliverBy)),
    referenceMediaIds: v.referenceFiles.map((f) => f.id),
  };
}
