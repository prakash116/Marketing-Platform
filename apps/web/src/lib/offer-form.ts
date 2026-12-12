import {
  JOB_LIMITS,
  OFFER_LIMITS,
  deliverableLabel,
  toISTDateString,
  type CreateOfferInput,
  type Deliverable,
} from "@aurevia/shared";

import { endOfIstDay, rupees } from "./job-wizard";

/** The "Send offer" form, kept as strings so inputs stay controlled; amounts in rupees. */
export interface OfferFormValues {
  title: string;
  brief: string;
  deliverables: Deliverable[];
  amount: string;
  /** YYYY-MM-DD, IST. */
  deliverBy: string;
  message: string;
}

export type OfferFormError =
  | "titleShort"
  | "briefShort"
  | "deliverablesRequired"
  | "amountRequired"
  | "amountRange"
  | "dateRequired"
  | "datePast";

export type OfferFormErrors = Partial<Record<keyof OfferFormValues, OfferFormError>>;

/** Pre-fill from a rate-card row (deliverable + its price) when the offer starts there. */
export function emptyOfferForm(rate?: { deliverable: Deliverable; pricePaise: number } | null) {
  return {
    title: rate ? deliverableLabel(rate.deliverable) : "",
    brief: "",
    deliverables: rate && rate.deliverable !== "CUSTOM" ? [rate.deliverable] : [],
    amount: rate ? String(Math.round(rate.pricePaise / 100)) : "",
    deliverBy: "",
    message: "",
  } satisfies OfferFormValues;
}

export function validateOfferForm(
  v: OfferFormValues,
  today: string = toISTDateString(new Date()),
): OfferFormErrors {
  const errors: OfferFormErrors = {};
  if (v.title.trim().length < 3) errors.title = "titleShort";
  if (v.brief.trim().length < 10) errors.brief = "briefShort";
  if (!v.deliverables.length) errors.deliverables = "deliverablesRequired";
  const amount = rupees(v.amount);
  if (amount === null) errors.amount = "amountRequired";
  else if (amount * 100 < JOB_LIMITS.budgetMinPaise || amount * 100 > JOB_LIMITS.budgetMaxPaise)
    errors.amount = "amountRange";
  if (!v.deliverBy) errors.deliverBy = "dateRequired";
  else if (v.deliverBy <= today) errors.deliverBy = "datePast";
  return errors;
}

export function toOfferInput(creatorId: string, v: OfferFormValues): CreateOfferInput {
  const message = v.message.trim();
  return {
    creatorId,
    title: v.title.trim().slice(0, OFFER_LIMITS.titleMax),
    brief: v.brief.trim(),
    deliverables: v.deliverables,
    amountPaise: (rupees(v.amount) ?? 0) * 100,
    deliverBy: new Date(endOfIstDay(v.deliverBy)),
    message: message || null,
  };
}
