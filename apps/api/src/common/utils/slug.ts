import { randomId } from "./ids";

/** "Food & Restaurants" → "food-and-restaurants", "Traveller/Tourist" → "traveller-tourist". */
export function slugify(input: string, maxLength = 80): string {
  return input
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, maxLength)
    .replace(/-+$/g, "");
}

/** Slug with a short random suffix, for user-generated titles that must be unique. */
export function uniqueSlug(input: string): string {
  const base = slugify(input, 60) || "item";
  return `${base}-${randomId(6)}`;
}
