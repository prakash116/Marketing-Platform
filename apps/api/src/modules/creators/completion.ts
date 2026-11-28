import { COMPLETION_ITEMS, type CompletionKey, type MissingItem } from "@aurevia/shared";

export interface CompletionInput {
  displayName: string | null;
  username: string | null;
  cityId: string | null;
  bio: string | null;
  avatarMediaId: string | null;
  platforms: number;
  types: number;
  categories: number;
  rates: number;
  samples: number;
  hasPayout: boolean;
  verified: boolean;
}

export const MIN_SAMPLES_FOR_COMPLETION = 3;

/**
 * Profile completion, computed on the server only.
 *   basic info 20 (name, username, city, bio, avatar: 4 each) · ≥1 platform 20 ·
 *   types 8 + categories 7 · rate card 15 · ≥3 samples 15 · payout 10 · verified 5
 * `missingItems` keeps the COMPLETION_ITEMS order.
 */
export function computeCompletion(input: CompletionInput): {
  percent: number;
  missingItems: MissingItem[];
} {
  const done: Record<CompletionKey, boolean> = {
    displayName: Boolean(input.displayName?.trim()),
    username: Boolean(input.username),
    city: Boolean(input.cityId),
    bio: Boolean(input.bio?.trim()),
    avatar: Boolean(input.avatarMediaId),
    platform: input.platforms > 0,
    types: input.types > 0,
    categories: input.categories > 0,
    rates: input.rates > 0,
    samples: input.samples >= MIN_SAMPLES_FOR_COMPLETION,
    payout: input.hasPayout,
    verified: input.verified,
  };
  let percent = 0;
  const missingItems: MissingItem[] = [];
  for (const item of COMPLETION_ITEMS) {
    if (done[item.key]) percent += item.weight;
    else missingItems.push({ ...item });
  }
  return { percent, missingItems };
}

/** A profile goes public (ACTIVE) once basic info, one platform and one rate are done. */
export function isPublishable(input: CompletionInput): boolean {
  const { missingItems } = computeCompletion(input);
  const blocking = new Set<CompletionKey>([
    "displayName",
    "username",
    "city",
    "bio",
    "avatar",
    "platform",
    "rates",
  ]);
  return !missingItems.some((m) => blocking.has(m.key));
}
