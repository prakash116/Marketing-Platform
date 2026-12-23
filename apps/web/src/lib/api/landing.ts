import {
  apiPath,
  type CreatorSearchCard,
  type FeaturedReview,
  type LookupsResponse,
  type PublicJobCard,
  type PublicPricing,
  type PublicStats,
  type Testimonial,
} from "@aurevia/shared";

import { serverEnv } from "@/config/server-env";

/**
 * Server-side reads for the landing page. Each helper returns `null` when the API is down or
 * slow, so a section can hide itself instead of blocking the page or showing fake rows.
 * Responses are cached by Next for `revalidate` seconds (the API caches them too).
 */
async function read<T>(path: string, revalidate: number): Promise<T | null> {
  try {
    const response = await fetch(`${serverEnv.API_INTERNAL_URL}${apiPath(path)}`, {
      next: { revalidate },
      signal: AbortSignal.timeout(5_000),
    });
    if (!response.ok) return null;
    const body = (await response.json()) as { data: T };
    return body.data;
  } catch {
    return null;
  }
}

export const getFeaturedCreators = (limit = 4) =>
  read<CreatorSearchCard[]>(`/public/creators/featured?limit=${limit}`, 300);

export const getPublicStats = () => read<PublicStats>("/public/stats", 600);

export const getPublicPricing = () => read<PublicPricing>("/public/pricing", 300);

export const getOpenJobs = (limit = 4) =>
  read<PublicJobCard[]>(`/public/jobs?limit=${limit}&sort=newest`, 120);

export const getFeaturedReviews = (limit = 4) =>
  read<FeaturedReview[]>(`/public/reviews/featured?limit=${limit}`, 300);

export const getTestimonials = () => read<Testimonial[]>("/public/testimonials", 600);

export const getLookups = () => read<LookupsResponse>("/lookups", 3600);
