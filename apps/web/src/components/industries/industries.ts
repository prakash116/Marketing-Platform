import {
  Dumbbell,
  GraduationCap,
  Scissors,
  ShoppingBag,
  Stethoscope,
  UtensilsCrossed,
} from "lucide-react";

import type { LucideIcon } from "lucide-react";

/** The six industry pages, in the order the header menu lists them. */
export const INDUSTRY_SLUGS = [
  "restaurants",
  "salons",
  "retail",
  "clinics",
  "gyms",
  "coaching",
] as const;

export type IndustrySlug = (typeof INDUSTRY_SLUGS)[number];

export function isIndustrySlug(value: string): value is IndustrySlug {
  return (INDUSTRY_SLUGS as readonly string[]).includes(value);
}

export const INDUSTRY_ICONS: Record<IndustrySlug, LucideIcon> = {
  restaurants: UtensilsCrossed,
  salons: Scissors,
  retail: ShoppingBag,
  clinics: Stethoscope,
  gyms: Dumbbell,
  coaching: GraduationCap,
};

/**
 * One palette per industry. Tailwind needs the full class names in source, so
 * each role is spelled out rather than built from a colour name at runtime.
 */
export interface IndustryPalette {
  /** Which hero shell the page opens with. */
  hero: "dark" | "light" | "band";
  eyebrow: string;
  cta: string;
  ring: string;
  tile: string;
  soft: string;
  text: string;
  border: string;
  dot: string;
  wash: string;
  glow: string;
}

export const INDUSTRY_PALETTES: Record<IndustrySlug, IndustryPalette> = {
  restaurants: {
    hero: "dark",
    eyebrow: "border-orange-300/25 bg-orange-400/10 text-orange-200",
    cta: "bg-linear-to-r from-orange-400 to-rose-400 text-orange-950 shadow-[0_16px_30px_-14px_rgb(251_146_60/0.9)]",
    ring: "focus-visible:ring-orange-500",
    tile: "bg-linear-to-br from-orange-400 to-rose-500 text-white",
    soft: "bg-orange-50 text-orange-900 dark:bg-orange-400/10 dark:text-orange-200",
    text: "text-orange-700 dark:text-orange-300",
    border: "open:border-orange-500/40 hover:border-orange-500/40",
    dot: "bg-orange-500",
    wash: "from-orange-50 to-rose-50",
    glow: "bg-orange-400/40",
  },
  salons: {
    hero: "light",
    eyebrow:
      "border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-300/20 dark:bg-rose-400/10 dark:text-rose-200",
    cta: "bg-linear-to-r from-rose-500 to-pink-500 text-white shadow-[0_16px_30px_-14px_rgb(244_63_94/0.8)]",
    ring: "focus-visible:ring-rose-500",
    tile: "bg-linear-to-br from-rose-400 to-pink-600 text-white",
    soft: "bg-rose-50 text-rose-900 dark:bg-rose-400/10 dark:text-rose-200",
    text: "text-rose-700 dark:text-rose-300",
    border: "open:border-rose-500/40 hover:border-rose-500/40",
    dot: "bg-rose-500",
    wash: "from-rose-50 to-pink-50",
    glow: "bg-rose-300/50",
  },
  retail: {
    hero: "band",
    eyebrow:
      "border-amber-300/40 bg-amber-100/70 text-amber-900 dark:border-amber-300/20 dark:bg-amber-400/10 dark:text-amber-200",
    cta: "bg-linear-to-r from-amber-500 to-orange-500 text-white shadow-[0_16px_30px_-14px_rgb(245_158_11/0.8)]",
    ring: "focus-visible:ring-amber-600",
    tile: "bg-linear-to-br from-amber-400 to-orange-500 text-white",
    soft: "bg-amber-50 text-amber-900 dark:bg-amber-400/10 dark:text-amber-200",
    text: "text-amber-800 dark:text-amber-300",
    border: "open:border-amber-500/40 hover:border-amber-500/40",
    dot: "bg-amber-500",
    wash: "from-amber-50 to-orange-50",
    glow: "bg-amber-300/50",
  },
  clinics: {
    hero: "light",
    eyebrow:
      "border-sky-200 bg-sky-50 text-sky-800 dark:border-sky-300/20 dark:bg-sky-400/10 dark:text-sky-200",
    cta: "bg-linear-to-r from-sky-600 to-cyan-600 text-white shadow-[0_16px_30px_-14px_rgb(2_132_199/0.8)]",
    ring: "focus-visible:ring-sky-600",
    tile: "bg-linear-to-br from-sky-400 to-cyan-600 text-white",
    soft: "bg-sky-50 text-sky-900 dark:bg-sky-400/10 dark:text-sky-200",
    text: "text-sky-700 dark:text-sky-300",
    border: "open:border-sky-500/40 hover:border-sky-500/40",
    dot: "bg-sky-500",
    wash: "from-sky-50 to-cyan-50",
    glow: "bg-sky-300/50",
  },
  gyms: {
    hero: "dark",
    eyebrow: "border-violet-300/25 bg-violet-400/10 text-violet-200",
    cta: "bg-linear-to-r from-violet-400 to-fuchsia-400 text-violet-950 shadow-[0_16px_30px_-14px_rgb(167_139_250/0.9)]",
    ring: "focus-visible:ring-violet-500",
    tile: "bg-linear-to-br from-violet-500 to-fuchsia-600 text-white",
    soft: "bg-violet-50 text-violet-900 dark:bg-violet-400/10 dark:text-violet-200",
    text: "text-violet-700 dark:text-violet-300",
    border: "open:border-violet-500/40 hover:border-violet-500/40",
    dot: "bg-violet-500",
    wash: "from-violet-50 to-fuchsia-50",
    glow: "bg-violet-400/40",
  },
  coaching: {
    hero: "band",
    eyebrow:
      "border-emerald-300/40 bg-emerald-100/70 text-emerald-900 dark:border-emerald-300/20 dark:bg-emerald-400/10 dark:text-emerald-200",
    cta: "bg-linear-to-r from-emerald-600 to-teal-600 text-white shadow-[0_16px_30px_-14px_rgb(5_150_105/0.8)]",
    ring: "focus-visible:ring-emerald-600",
    tile: "bg-linear-to-br from-emerald-400 to-teal-600 text-white",
    soft: "bg-emerald-50 text-emerald-900 dark:bg-emerald-400/10 dark:text-emerald-200",
    text: "text-emerald-700 dark:text-emerald-300",
    border: "open:border-emerald-500/40 hover:border-emerald-500/40",
    dot: "bg-emerald-500",
    wash: "from-emerald-50 to-teal-50",
    glow: "bg-emerald-300/50",
  },
};

/** The sections a page can be built from, in the order that page lists them. */
/** Photographs for the band under each hero. A trade without one shows no band yet. */
export const INDUSTRY_PHOTOS: Partial<Record<IndustrySlug, string>> = {
  restaurants: "/images/industries/restaurants.webp",
  salons: "/images/industries/salons.webp",
  retail: "/images/industries/retail.webp",
  clinics: "/images/industries/clinics.webp",
  gyms: "/images/industries/gyms.webp",
  coaching: "/images/industries/coaching.webp",
};

export type SectionKey = "week" | "plays" | "rhythm" | "honesty" | "faq" | "others";

export interface IndustryLayout {
  order: readonly SectionKey[];
  /** How the week's five moments are drawn. */
  week: "chat" | "book" | "strip" | "roster" | "board" | "timetable";
  /** How the four plays are drawn. */
  plays: "menu" | "split" | "catalogue" | "list" | "tiles" | "flashcards";
  /** How the rhythm stages are drawn. */
  rhythm: "seasons" | "chain" | "months" | "stepper" | "sets" | "notebook";
  honesty: "panel" | "rules" | "bar";
  faqColumns: 1 | 2;
  /** Which section carries the drawn artefact (the hero carries the 3D object). */
  artefactIn: SectionKey;
}

/**
 * No two pages share a section order or a renderer triple. The spine is the
 * same information; the page you land on is not the same page.
 */
export const INDUSTRY_LAYOUTS: Record<IndustrySlug, IndustryLayout> = {
  restaurants: {
    order: ["week", "plays", "rhythm", "faq", "honesty", "others"],
    week: "chat",
    plays: "menu",
    rhythm: "seasons",
    honesty: "bar",
    faqColumns: 1,
    artefactIn: "week",
  },
  salons: {
    order: ["week", "rhythm", "plays", "honesty", "faq", "others"],
    week: "book",
    plays: "split",
    rhythm: "chain",
    honesty: "panel",
    faqColumns: 2,
    artefactIn: "week",
  },
  retail: {
    order: ["rhythm", "plays", "week", "faq", "honesty", "others"],
    week: "strip",
    plays: "catalogue",
    rhythm: "months",
    honesty: "bar",
    faqColumns: 2,
    artefactIn: "plays",
  },
  clinics: {
    order: ["honesty", "rhythm", "week", "plays", "faq", "others"],
    week: "roster",
    plays: "list",
    rhythm: "stepper",
    honesty: "rules",
    faqColumns: 1,
    artefactIn: "rhythm",
  },
  gyms: {
    order: ["rhythm", "week", "plays", "faq", "honesty", "others"],
    week: "board",
    plays: "tiles",
    rhythm: "sets",
    honesty: "panel",
    faqColumns: 2,
    artefactIn: "rhythm",
  },
  coaching: {
    order: ["week", "plays", "rhythm", "honesty", "faq", "others"],
    week: "timetable",
    plays: "flashcards",
    rhythm: "notebook",
    honesty: "rules",
    faqColumns: 2,
    artefactIn: "week",
  },
};
