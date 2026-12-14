import { JOB_LIMITS, type CreatorRateView, type Deliverable } from "@aurevia/shared";

export interface QuoteDefault {
  /** Pre-filled quote, in paise. */
  paise: number;
  /** Where it came from: the creator's rate card, or the job's budget when no rate matches. */
  source: "rates" | "budget";
}

/**
 * Starting quote for an application: the sum of the creator's rate-card prices for the job's
 * deliverables (one each); when none of them is on the card, the top of the job's budget.
 * The creator can always change it; it is clamped to what the API accepts.
 */
export function defaultQuote(
  job: { deliverables: Deliverable[]; budgetMaxPaise: number },
  rates: Pick<CreatorRateView, "deliverable" | "pricePaise">[] | undefined,
): QuoteDefault {
  let total = 0;
  for (const deliverable of new Set(job.deliverables)) {
    // A card can list the same deliverable twice (e.g. two reel lengths): take the cheapest.
    const prices = (rates ?? [])
      .filter((r) => r.deliverable === deliverable)
      .map((r) => r.pricePaise);
    if (prices.length) total += Math.min(...prices);
  }
  const clamp = (v: number) =>
    Math.min(JOB_LIMITS.budgetMaxPaise, Math.max(JOB_LIMITS.budgetMinPaise, v));
  return total > 0
    ? { paise: clamp(total), source: "rates" }
    : { paise: clamp(job.budgetMaxPaise), source: "budget" };
}
