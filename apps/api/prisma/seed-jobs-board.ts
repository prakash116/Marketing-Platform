/* eslint-disable no-console -- a CLI script: console output is its UI. */
/**
 * LOCAL ONLY. Fills the public jobs board (`/jobs`) with open briefs from three kinds of poster:
 * agencies running campaigns for brands, local businesses, and individual customers (a wedding,
 * a home bakery, an alumni meet) who hire a creator once.
 *
 *   pnpm --filter @aurevia/api db:seed:jobs
 *   pnpm --filter @aurevia/api db:seed:jobs -- --keep-expired   # leave old OPEN jobs as they are
 *
 * Idempotent: posters are upserted by phone, and this script's jobs are replaced by title on each
 * run. Older OPEN jobs from other seeds whose apply-by date has passed (so the public board hides
 * them) get a fresh deadline, unless `--keep-expired` is passed. Refuses to run in production.
 */
import { slugifyBusinessName } from "@aurevia/shared";
import { Prisma, type Deliverable, type PrismaClient } from "@prisma/client";
import { Redis } from "ioredis";

import { CacheKeys } from "../src/common/cache-keys";
import { createScriptClient } from "./client";

if (process.env.NODE_ENV === "production") {
  throw new Error("seed-jobs-board is a local-only script");
}

const DAY = 86_400_000;
const now = Date.now();
const days = (n: number) => new Date(now + n * DAY);
const rupees = (n: number) => n * 100;

type PosterKind = "AGENCY" | "BUSINESS" | "CUSTOMER";

interface Poster {
  /** Stable key used by the jobs below. */
  key: string;
  kind: PosterKind;
  phone: string;
  name: string;
  city: string;
  category: string;
  tagline: string;
  about: string;
  verified?: boolean;
}

/**
 * Agencies and customers are created here; businesses prefer the matching profile that
 * `import`/`seed-dev` already made (matched by name) and are only created when missing.
 */
const POSTERS: Poster[] = [
  // ---- agencies ------------------------------------------------------------------------------
  {
    key: "pixel",
    kind: "AGENCY",
    phone: "+919900000021",
    name: "Pixel & Pepper Media",
    city: "Hyderabad",
    category: "Fashion",
    tagline: "Creator campaigns for D2C brands",
    about:
      "An influencer agency running creator campaigns for fashion and lifestyle brands across India. We brief, you create, we handle the client.",
    verified: true,
  },
  {
    key: "northstar",
    kind: "AGENCY",
    phone: "+919900000022",
    name: "Northstar Influence Co",
    city: "Pune",
    category: "Fitness & Gym",
    tagline: "Fitness and wellness creator collabs",
    about:
      "A boutique agency pairing gyms, nutrition and wellness brands with local fitness creators.",
    verified: true,
  },
  {
    key: "brandwagon",
    kind: "AGENCY",
    phone: "+919900000023",
    name: "Brandwagon Digital",
    city: "Bengaluru",
    category: "Tech",
    tagline: "Performance creatives for apps and gadgets",
    about:
      "We produce UGC and creator ads for consumer apps and electronics brands. Fast briefs, quick approvals, repeat work for creators we like.",
  },
  // ---- businesses -----------------------------------------------------------------------------
  {
    key: "spice",
    kind: "BUSINESS",
    phone: "+919900000001",
    name: "Spice Route Kitchen",
    city: "Delhi",
    category: "Food & Restaurants",
    tagline: "Regional Indian plates, slow-cooked",
    about: "A 60-cover restaurant serving regional Indian food from six states.",
    verified: true,
  },
  {
    key: "glow",
    kind: "BUSINESS",
    phone: "+919900000002",
    name: "Glow Beauty Studio",
    city: "New Delhi",
    category: "Beauty & Salon",
    tagline: "Bridal, skin and spa under one roof",
    about: "A family-run salon and spa known for bridal makeovers.",
  },
  {
    key: "chai",
    kind: "BUSINESS",
    phone: "+919900000024",
    name: "Chai Point Café",
    city: "Mumbai",
    category: "Food & Restaurants",
    tagline: "Cutting chai, all-day breakfast",
    about: "Three neighbourhood cafés in Mumbai with a loyal breakfast crowd.",
  },
  {
    key: "fitfuel",
    kind: "BUSINESS",
    phone: "+919900000025",
    name: "FitFuel Nutrition",
    city: "Bengaluru",
    category: "Fitness & Gym",
    tagline: "Clean protein, made in India",
    about: "A D2C nutrition brand selling whey, bars and electrolytes.",
    verified: true,
  },
  {
    key: "wanderlust",
    kind: "BUSINESS",
    phone: "+919900000026",
    name: "Wanderlust Holidays",
    city: "Jaipur",
    category: "Travel",
    tagline: "Rajasthan, the slow way",
    about: "A boutique travel company running heritage and desert itineraries.",
  },
  {
    key: "gadgetkart",
    kind: "BUSINESS",
    phone: "+919900000027",
    name: "GadgetKart",
    city: "Hyderabad",
    category: "Retail",
    tagline: "Phones, audio and accessories",
    about: "An electronics store chain with four outlets and an online shop.",
    verified: true,
  },
  // ---- customers: individuals hiring once ----------------------------------------------------
  {
    key: "mehta",
    kind: "CUSTOMER",
    phone: "+919900000031",
    name: "Mehta Family Wedding",
    city: "Jaipur",
    category: "Other",
    tagline: "Three days of functions in December",
    about: "A family hiring creators for the wedding week, not a business.",
  },
  {
    key: "riya",
    kind: "CUSTOMER",
    phone: "+919900000032",
    name: "Riya's Home Bakery",
    city: "Gurugram",
    category: "Food & Restaurants",
    tagline: "Custom cakes from a home kitchen",
    about: "A home baker taking orders on Instagram and WhatsApp.",
  },
  {
    key: "alumni",
    kind: "CUSTOMER",
    phone: "+919900000033",
    name: "DPS Noida Alumni Meet",
    city: "Noida",
    category: "Education & Coaching",
    tagline: "Batch of 2010, 15-year reunion",
    about: "An alumni committee organising a one-day reunion.",
  },
  {
    key: "sharma",
    kind: "CUSTOMER",
    phone: "+919900000034",
    name: "Dr. Sharma's Dental Clinic",
    city: "Lucknow",
    category: "Health & Clinics",
    tagline: "Family dentistry, Gomti Nagar",
    about: "A single-doctor clinic looking for its first creator collaboration.",
  },
];

interface JobSpec {
  poster: string;
  title: string;
  description: string;
  deliverables: Deliverable[];
  creatorTypes?: string[];
  category?: string;
  /** Omit for the poster's city; null for remote. */
  city?: string | null;
  budget: [number, number];
  creatorsNeeded?: number;
  applyIn: number;
  deliverIn: number;
  /** Days ago the brief was posted (so "Posted" and "New" vary). */
  postedAgo: number;
}

const JOBS: JobSpec[] = [
  // ---- agencies ------------------------------------------------------------------------------
  {
    poster: "pixel",
    title: "Festive wear lookbook reels for a D2C ethnic brand",
    description:
      "Our client is launching a 40-piece festive collection. We need 3 styled reels (15–30s) per creator, shot at home or outdoors, with outfits couriered to you. Usage rights for 90 days on the brand's handles and paid ads.",
    deliverables: ["INSTA_REEL", "INSTA_STORY"],
    creatorTypes: ["Model", "Content Creator"],
    category: "Fashion",
    city: null,
    budget: [12_000, 25_000],
    creatorsNeeded: 6,
    applyIn: 9,
    deliverIn: 24,
    postedAgo: 0,
  },
  {
    poster: "pixel",
    title: "Campus ambassador shoot for a sneaker drop in Hyderabad",
    description:
      "A one-day shoot at two college campuses plus a 24-hour story takeover. Sneakers are yours to keep. We provide the crew; you bring the energy and your audience.",
    deliverables: ["INSTA_STORY", "INSTA_POST", "EVENT_APPEARANCE"],
    creatorTypes: ["Content Creator", "Model"],
    category: "Fashion",
    budget: [8_000, 15_000],
    creatorsNeeded: 3,
    applyIn: 6,
    deliverIn: 18,
    postedAgo: 1,
  },
  {
    poster: "northstar",
    title: "30-day transformation series with a Pune gym chain",
    description:
      "Document a 30-day training block at the client's gym: one reel a week plus stories on training days. Membership and a nutrition plan included. We're looking for creators who actually train.",
    deliverables: ["INSTA_REEL", "YT_SHORT", "INSTA_STORY"],
    creatorTypes: ["Content Creator"],
    category: "Fitness & Gym",
    budget: [20_000, 40_000],
    creatorsNeeded: 2,
    applyIn: 12,
    deliverIn: 50,
    postedAgo: 2,
  },
  {
    poster: "northstar",
    title: "Yoga mat unboxing + routine video (remote)",
    description:
      "A 60–90s unboxing and a 5-minute follow-along routine for a cork yoga mat brand. Remote: the mat ships to you. Script outline provided, your voice and your style.",
    deliverables: ["YT_VIDEO", "INSTA_REEL"],
    creatorTypes: ["Content Creator", "UGC Creator"],
    category: "Fitness & Gym",
    city: null,
    budget: [6_000, 12_000],
    creatorsNeeded: 4,
    applyIn: 15,
    deliverIn: 30,
    postedAgo: 3,
  },
  {
    poster: "brandwagon",
    title: "UGC ad creatives for a UPI payments app",
    description:
      "Six 15–20s vertical UGC videos showing real moments: splitting a bill, paying a chaiwala, sending money home. Shot on phone, raw and honest. Hindi, Kannada or Tamil welcome. Full ad usage rights.",
    deliverables: ["UGC_VIDEO"],
    creatorTypes: ["UGC Creator", "Content Creator"],
    category: "Tech",
    city: null,
    budget: [15_000, 30_000],
    creatorsNeeded: 8,
    applyIn: 7,
    deliverIn: 21,
    postedAgo: 0,
  },
  {
    poster: "brandwagon",
    title: "Tech reviewer for a budget earbuds launch in Bengaluru",
    description:
      "An honest 8–10 minute review on YouTube plus two shorts, filmed with the retail unit we send a week before launch. Embargo lifts on launch day.",
    deliverables: ["YT_VIDEO", "YT_SHORT"],
    creatorTypes: ["Content Creator", "Video Editor"],
    category: "Tech",
    budget: [25_000, 50_000],
    creatorsNeeded: 2,
    applyIn: 10,
    deliverIn: 28,
    postedAgo: 4,
  },
  // ---- businesses -----------------------------------------------------------------------------
  {
    poster: "spice",
    title: "Reel for our new winter menu launch",
    description:
      "A 30s reel featuring 3 dishes from the new winter menu, shot at the restaurant during a hosted tasting. We want the steam, the colours and your honest first bite.",
    deliverables: ["INSTA_REEL"],
    creatorTypes: ["Food Blogger", "Content Creator"],
    category: "Food & Restaurants",
    budget: [4_000, 8_000],
    creatorsNeeded: 2,
    applyIn: 8,
    deliverIn: 20,
    postedAgo: 1,
  },
  {
    poster: "spice",
    title: "Food photographer for the new menu card",
    description:
      "A half-day shoot of 18 dishes for our printed menu and delivery-app listings. Studio lights available; bring your own camera. Edited high-res files within a week.",
    deliverables: ["CUSTOM"],
    creatorTypes: ["Photographer"],
    category: "Food & Restaurants",
    budget: [10_000, 18_000],
    applyIn: 5,
    deliverIn: 14,
    postedAgo: 6,
  },
  {
    poster: "glow",
    title: "Bridal makeover before/after reel",
    description:
      "Shot at our studio on a real bridal trial. One 30–45s reel and a carousel post with the final look. Hair, makeup and saree draping all on us.",
    deliverables: ["INSTA_REEL", "INSTA_POST"],
    creatorTypes: ["Model", "Content Creator"],
    category: "Beauty & Salon",
    budget: [5_000, 12_000],
    creatorsNeeded: 2,
    applyIn: 11,
    deliverIn: 25,
    postedAgo: 2,
  },
  {
    poster: "glow",
    title: "Spa day vlog: new Korean facial package",
    description:
      "Come in for the full 90-minute facial, film your experience and post a short and 3–4 stories. Skincare kit to take home.",
    deliverables: ["YT_SHORT", "INSTA_STORY", "STORE_VISIT"],
    category: "Beauty & Salon",
    budget: [3_000, 6_000],
    creatorsNeeded: 3,
    applyIn: 4,
    deliverIn: 16,
    postedAgo: 7,
  },
  {
    poster: "chai",
    title: "Weekend breakfast story takeover at our Bandra café",
    description:
      "Spend a Sunday morning at the café, try the new breakfast menu and post 5–6 stories through the morning. Food and chai on us, plus a fee.",
    deliverables: ["INSTA_STORY", "STORE_VISIT"],
    creatorTypes: ["Food Blogger"],
    category: "Food & Restaurants",
    budget: [2_500, 5_000],
    creatorsNeeded: 4,
    applyIn: 3,
    deliverIn: 12,
    postedAgo: 5,
  },
  {
    poster: "chai",
    title: "Mumbai chai spots reel featuring our three cafés",
    description:
      "A travel-style reel visiting all three outlets in a day. We'll arrange cabs and a host at each stop.",
    deliverables: ["INSTA_REEL"],
    creatorTypes: ["Traveller/Tourist", "Food Blogger"],
    category: "Food & Restaurants",
    budget: [6_000, 10_000],
    applyIn: 14,
    deliverIn: 30,
    postedAgo: 0,
  },
  {
    poster: "fitfuel",
    title: "Protein bar taste test with your gym buddies",
    description:
      "A fun 30s reel: blind taste test of our 5 new flavours with 2–3 friends. We send a box of 20 bars. Any city.",
    deliverables: ["INSTA_REEL", "YT_SHORT"],
    creatorTypes: ["Content Creator"],
    category: "Fitness & Gym",
    city: null,
    budget: [3_000, 7_000],
    creatorsNeeded: 10,
    applyIn: 20,
    deliverIn: 35,
    postedAgo: 1,
  },
  {
    poster: "fitfuel",
    title: "Chef-made high-protein recipes (3 videos)",
    description:
      "Three 60s recipe videos using our whey and peanut butter: a breakfast, a snack and a dessert. Recipes are yours; we only check the macros.",
    deliverables: ["YT_SHORT", "INSTA_REEL"],
    creatorTypes: ["Chef", "Food Blogger"],
    category: "Fitness & Gym",
    city: null,
    budget: [9_000, 15_000],
    creatorsNeeded: 2,
    applyIn: 13,
    deliverIn: 30,
    postedAgo: 3,
  },
  {
    poster: "wanderlust",
    title: "3-night desert itinerary in Jaisalmer, fully hosted",
    description:
      "Join our small-group desert trip (camp stay, dune safari, village visit). Deliver one 60s reel, one YouTube video and a stories diary. Travel from Jaipur covered.",
    deliverables: ["YT_VIDEO", "INSTA_REEL", "INSTA_STORY"],
    creatorTypes: ["Traveller/Tourist", "Photographer"],
    category: "Travel",
    budget: [15_000, 30_000],
    creatorsNeeded: 2,
    applyIn: 16,
    deliverIn: 45,
    postedAgo: 2,
  },
  {
    poster: "wanderlust",
    title: "Heritage walk photos for our new brochure",
    description:
      "A sunrise photo walk through the old city with our guide. 40 edited photos, people and architecture, for print and web.",
    deliverables: ["CUSTOM"],
    creatorTypes: ["Photographer"],
    category: "Travel",
    budget: [7_000, 12_000],
    applyIn: 6,
    deliverIn: 20,
    postedAgo: 8,
  },
  {
    poster: "gadgetkart",
    title: "Unbox and demo the new foldable at our Banjara Hills store",
    description:
      "In-store unboxing of a new foldable phone the day it lands, plus a 24h story takeover answering follower questions. Device stays with the store; fee is paid.",
    deliverables: ["STORE_VISIT", "INSTA_REEL", "INSTA_STORY"],
    creatorTypes: ["Content Creator", "Anchor"],
    category: "Retail",
    budget: [8_000, 14_000],
    creatorsNeeded: 2,
    applyIn: 2,
    deliverIn: 10,
    postedAgo: 9,
  },
  {
    poster: "gadgetkart",
    title: "Budget phone comparison video, your pick vs ours",
    description:
      "A 6–8 minute comparison of two sub-₹20k phones we stock. Both units provided for two weeks. Honest verdict required; we don't script it.",
    deliverables: ["YT_VIDEO"],
    creatorTypes: ["Content Creator", "Video Editor"],
    category: "Retail",
    city: null,
    budget: [12_000, 20_000],
    applyIn: 9,
    deliverIn: 26,
    postedAgo: 4,
  },
  // ---- customers: one-off briefs from individuals --------------------------------------------
  {
    poster: "mehta",
    title: "Wedding content creator for 3 days of functions in Jaipur",
    description:
      "Not a photographer: we have one. We want someone to shoot phone-first reels and stories of the mehendi, sangeet and wedding for the family's handles, edited same day. Stay and meals arranged.",
    deliverables: ["INSTA_REEL", "INSTA_STORY", "EVENT_APPEARANCE"],
    creatorTypes: ["Content Creator", "Video Editor"],
    budget: [25_000, 45_000],
    applyIn: 7,
    deliverIn: 20,
    postedAgo: 1,
  },
  {
    poster: "mehta",
    title: "Anchor for our sangeet night",
    description:
      "A lively Hindi/English anchor to host the sangeet performances and games for about 150 guests. 4 hours on the evening of the 14th.",
    deliverables: ["EVENT_APPEARANCE"],
    creatorTypes: ["Anchor"],
    budget: [15_000, 25_000],
    applyIn: 5,
    deliverIn: 18,
    postedAgo: 3,
  },
  {
    poster: "riya",
    title: "Cake-cutting reel for my home bakery's Instagram",
    description:
      "I bake custom cakes from home. Looking for one creator in Gurugram to film a satisfying cake-reveal reel and a short review. Cake is yours after the shoot.",
    deliverables: ["INSTA_REEL"],
    creatorTypes: ["Food Blogger", "Content Creator"],
    category: "Food & Restaurants",
    budget: [1_500, 3_000],
    applyIn: 10,
    deliverIn: 21,
    postedAgo: 0,
  },
  {
    poster: "alumni",
    title: "Reunion after-movie and live stories",
    description:
      "One-day reunion at a Noida banquet hall: 2–3 minute after-movie plus live stories on the batch page. 10am to 6pm, lunch included.",
    deliverables: ["EVENT_APPEARANCE", "YT_VIDEO", "INSTA_STORY"],
    creatorTypes: ["Video Editor", "Content Creator"],
    category: "Education & Coaching",
    budget: [10_000, 18_000],
    applyIn: 12,
    deliverIn: 30,
    postedAgo: 2,
  },
  {
    poster: "sharma",
    title: "Patient-friendly explainer reels for a dental clinic",
    description:
      "Four 30s reels explaining common procedures in simple Hindi (cleaning, braces, root canal, whitening). Filmed at the clinic with the doctor. Our first time working with a creator, so clear communication matters.",
    deliverables: ["INSTA_REEL"],
    creatorTypes: ["Content Creator", "Anchor"],
    category: "Health & Clinics",
    budget: [5_000, 9_000],
    applyIn: 18,
    deliverIn: 40,
    postedAgo: 1,
  },
  {
    poster: "sharma",
    title: "Clinic photos for Google Business and the website",
    description:
      "Interior and team photos, about 25 edited images, in one 2-hour session on a Sunday.",
    deliverables: ["CUSTOM"],
    creatorTypes: ["Photographer"],
    category: "Health & Clinics",
    budget: [3_000, 5_000],
    applyIn: 8,
    deliverIn: 20,
    postedAgo: 6,
  },
];

async function upsertPoster(
  prisma: PrismaClient,
  poster: Poster,
  lookups: { cities: Map<string, { id: string; state: string }>; categories: Map<string, string> },
): Promise<{ id: string; userId: string }> {
  const city = lookups.cities.get(poster.city);
  if (!city) throw new Error(`Unknown city "${poster.city}" for ${poster.name}`);
  const categoryId = lookups.categories.get(poster.category) ?? null;

  // Businesses that another seed already created are reused by name, so their jobs, contracts
  // and reviews stay attached to one profile.
  const existing = await prisma.businessProfile.findFirst({
    where: { businessName: poster.name, deletedAt: null },
    select: { id: true, userId: true, slug: true },
  });

  const slug = slugifyBusinessName(poster.name);
  const profileFields = {
    businessName: poster.name,
    accountType: poster.kind === "AGENCY" ? ("AGENCY" as const) : ("BUSINESS" as const),
    categoryId,
    cityId: city.id,
    state: city.state,
    tagline: poster.tagline,
    about: poster.about,
    teamSize:
      poster.kind === "AGENCY"
        ? ("T11_50" as const)
        : poster.kind === "CUSTOMER"
          ? ("SOLO" as const)
          : ("T2_10" as const),
    languages: ["hi", "en"],
    verificationStatus: poster.verified ? ("VERIFIED" as const) : ("NONE" as const),
    status: "ACTIVE" as const,
    onboardingStep: 5,
    onboardingCompletedAt: new Date(),
    completionPercent: 100,
  };

  if (existing) {
    await prisma.businessProfile.update({
      where: { id: existing.id },
      // Keep whatever slug the profile already has; only fill a missing one.
      data: { ...profileFields, slug: existing.slug ?? slug },
    });
    return existing;
  }

  const user = await prisma.user.upsert({
    where: { phone: poster.phone },
    create: {
      phone: poster.phone,
      name: poster.name,
      roles: ["BUSINESS"],
      activeRole: "BUSINESS",
    },
    update: {},
  });
  const taken = await prisma.businessProfile.findUnique({ where: { slug }, select: { id: true } });
  const profile = await prisma.businessProfile.upsert({
    where: { userId: user.id },
    create: { ...profileFields, userId: user.id, slug: taken ? `${slug}-${poster.key}` : slug },
    update: profileFields,
  });
  return { id: profile.id, userId: user.id };
}

async function main() {
  const keepExpired = process.argv.includes("--keep-expired");
  const prisma = createScriptClient();
  const redis = new Redis(process.env.REDIS_URL ?? "redis://localhost:6379", {
    maxRetriesPerRequest: 1,
  });

  try {
    const [cities, categories, creatorTypes] = await Promise.all([
      prisma.city.findMany({ select: { id: true, name: true, state: true } }),
      prisma.category.findMany({ select: { id: true, name: true } }),
      prisma.creatorType.findMany({ select: { id: true, name: true } }),
    ]);
    const lookups = {
      cities: new Map(cities.map((c) => [c.name, { id: c.id, state: c.state }])),
      categories: new Map(categories.map((c) => [c.name, c.id])),
    };
    const creatorTypeId = new Map(creatorTypes.map((t) => [t.name, t.id]));
    if (lookups.cities.size === 0 || lookups.categories.size === 0) {
      throw new Error("Lookups are empty: run `pnpm --filter @aurevia/api db:seed` first.");
    }

    // ---- posters ----
    const posters = new Map<string, { id: string; userId: string; poster: Poster }>();
    for (const poster of POSTERS) {
      const row = await upsertPoster(prisma, poster, lookups);
      posters.set(poster.key, { ...row, poster });
    }
    console.log(`Posters ready: ${POSTERS.length} (agencies, businesses and customers)`);

    // ---- this script's jobs: replace by title ----
    const posterIds = [...posters.values()].map((p) => p.id);
    const titles = JOBS.map((j) => j.title);
    const stale = await prisma.job.findMany({
      where: { businessId: { in: posterIds }, title: { in: titles } },
      select: { id: true },
    });
    if (stale.length) {
      const ids = stale.map((j) => j.id);
      // Conversation -> Job is SetNull, so remove those first; the rest cascades.
      await prisma.conversation.deleteMany({ where: { jobId: { in: ids } } });
      await prisma.job.deleteMany({ where: { id: { in: ids } } });
    }

    let created = 0;
    for (const spec of JOBS) {
      const owner = posters.get(spec.poster);
      if (!owner) throw new Error(`Unknown poster "${spec.poster}"`);
      const cityName = spec.city === undefined ? owner.poster.city : spec.city;
      const cityId = cityName === null ? null : (lookups.cities.get(cityName)?.id ?? null);
      const categoryName = spec.category ?? owner.poster.category;
      const categoryIds = [lookups.categories.get(categoryName)].filter((id): id is string => !!id);
      const creatorTypeIds = (spec.creatorTypes ?? [])
        .map((name) => creatorTypeId.get(name))
        .filter((id): id is string => !!id);

      await prisma.job.create({
        data: {
          businessId: owner.id,
          title: spec.title,
          description: spec.description,
          deliverables: spec.deliverables,
          creatorTypeIds,
          categoryIds,
          cityId,
          budgetMinPaise: rupees(spec.budget[0]),
          budgetMaxPaise: rupees(spec.budget[1]),
          creatorsNeeded: spec.creatorsNeeded ?? 1,
          status: "OPEN",
          applyBy: days(spec.applyIn),
          deliverBy: days(spec.deliverIn),
          createdAt: days(-spec.postedAgo),
        },
      });
      created += 1;
    }
    console.log(`Jobs created: ${created}`);

    // ---- older OPEN jobs whose deadline passed: give them a fresh one ----
    if (!keepExpired) {
      const expired = await prisma.job.findMany({
        where: { status: "OPEN", applyBy: { lt: new Date() } },
        select: { id: true },
      });
      for (const [index, job] of expired.entries()) {
        const applyIn = 5 + (index % 20);
        await prisma.job.update({
          where: { id: job.id },
          data: { applyBy: days(applyIn), deliverBy: days(applyIn + 14) },
        });
      }
      console.log(`Expired OPEN jobs refreshed: ${expired.length}`);
    }

    // ---- caches: the board is versioned; the landing page caches the open-jobs count ----
    await redis.incr(`cache:${CacheKeys.publicJobsVersion()}`);
    const landingKeys = await redis.keys("cache:landing:*");
    if (landingKeys.length) await redis.del(...landingKeys);

    const open = await prisma.job.count({
      where: { status: "OPEN", applyBy: { gt: new Date() }, business: { status: "ACTIVE" } },
    });
    console.log(`\nDone. ${open} jobs now show on http://localhost:3000/jobs`);
  } finally {
    await prisma.$disconnect();
    redis.disconnect();
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});

// Keep Prisma's enum type referenced so a schema rename is caught at compile time.
export type SeededDeliverable = Prisma.JobCreateInput["deliverables"];
