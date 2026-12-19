/* eslint-disable no-console */
/**
 * LOCAL ONLY. Gives five photo creators a complete portfolio (headline, availability,
 * audience, work items with thumbnails, experience, training, reviews on their completed
 * projects, accepted connections) and leaves one creator almost empty, so the public page and
 * the editor can be clicked through with real-looking data.
 *
 *   pnpm --filter @aurevia/api db:seed:portfolios
 *
 * Idempotent: clears the rows it owns (and their MinIO objects) before writing. Run after
 * `db:import:creators` and `db:seed:activity`, which create the creators and their contracts.
 */
import { randomUUID } from "node:crypto";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { DeleteObjectsCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { DEFAULT_PORTFOLIO_SECTIONS, type MediaPurpose } from "@aurevia/shared";
import { Prisma, PrismaClient } from "@prisma/client";
import { createScriptClient } from "./client";
import { Redis } from "ioredis";
import sharp from "sharp";
import { CacheKeys } from "../src/common/cache-keys";
import { processImage } from "../src/modules/media/image-pipeline";
import { originalKey, variantKey } from "../src/modules/media/media.keys";

if (existsSync(resolve(__dirname, "../.env"))) process.loadEnvFile(resolve(__dirname, "../.env"));

const env = (name: string, fallback?: string): string => {
  const value = process.env[name] ?? fallback;
  if (!value) throw new Error(`${name} is not set (expected in apps/api/.env)`);
  return value;
};

const s3 = new S3Client({
  region: env("S3_REGION", "us-east-1"),
  endpoint: process.env.S3_ENDPOINT,
  forcePathStyle: process.env.S3_FORCE_PATH_STYLE === "true",
  credentials: {
    accessKeyId: env("S3_ACCESS_KEY_ID"),
    secretAccessKey: env("S3_SECRET_ACCESS_KEY"),
  },
});
const bucket = env("S3_BUCKET_MEDIA");

/** Marks rows this script created, so re-runs remove only their own data. */
const TAG = "seed-portfolios";

// ---------------------------------------------------------------------------------------------
// Content per creator
// ---------------------------------------------------------------------------------------------

type Work =
  | {
      kind: "REEL_LINK" | "VIDEO_LINK";
      title: string;
      url: string;
      brand?: string;
      cat: string;
      views: number;
      likes: number;
      date: string;
      featured?: boolean;
    }
  | {
      kind: "CAMPAIGN";
      title: string;
      brand: string;
      cat: string;
      date: string;
      featured?: boolean;
      platform?: "INSTAGRAM" | "YOUTUBE";
    };

interface Portfolio {
  username: string;
  headline: string;
  availability: "OPEN" | "BUSY" | "NOT_AVAILABLE";
  availableFrom?: string;
  workModes: ("REMOTE" | "ON_SITE" | "TRAVEL")[];
  audience: {
    topCities: string[];
    ageRange: string;
    genderSplit: { female: number; male: number };
  };
  work: Work[];
  experience: {
    title: string;
    organisation: string;
    type: "BRAND_COLLAB" | "AGENCY" | "FREELANCE" | "FULL_TIME" | "EVENT";
    start: string;
    end?: string;
    location?: string;
    description?: string;
  }[];
  training: {
    name: string;
    institute: string;
    year: number;
    credentialUrl?: string;
    certificate?: boolean;
  }[];
  reviews: { rating: number; text: string }[];
  accent: "primary" | "accent" | "success" | "info";
}

const ig = (id: string) => `https://www.instagram.com/reel/${id}/`;
const yt = (id: string) => `https://www.youtube.com/watch?v=${id}`;

const PORTFOLIOS: Portfolio[] = [
  {
    username: "vikram.laughs",
    headline: "Comedy creator · Punjabi + Hindi",
    availability: "OPEN",
    workModes: ["REMOTE", "ON_SITE", "TRAVEL"],
    audience: {
      topCities: ["Chandigarh", "Ludhiana", "Delhi"],
      ageRange: "18–34",
      genderSplit: { female: 38, male: 62 },
    },
    work: [
      {
        kind: "REEL_LINK",
        title: "Office WiFi vs Monday",
        url: ig("vk_office_wifi"),
        cat: "Comedy",
        views: 2_400_000,
        likes: 186_000,
        date: "2026-09-14",
        featured: true,
      },
      {
        kind: "REEL_LINK",
        title: "Punjabi mom and the gym",
        url: ig("vk_mom_gym"),
        cat: "Comedy",
        views: 1_100_000,
        likes: 94_000,
        date: "2026-07-02",
        featured: true,
      },
      {
        kind: "CAMPAIGN",
        title: "FitFuel launch sketches",
        brand: "FitFuel Nutrition",
        cat: "Fitness",
        date: "2026-06-10",
        featured: true,
        platform: "INSTAGRAM",
      },
      {
        kind: "VIDEO_LINK",
        title: "Chandigarh traffic, explained",
        url: yt("vk_traffic"),
        cat: "Comedy",
        views: 640_000,
        likes: 41_000,
        date: "2026-04-21",
      },
      {
        kind: "CAMPAIGN",
        title: "Diwali gifting series",
        brand: "GadgetKart",
        cat: "Tech",
        date: "2025-10-30",
      },
    ],
    experience: [
      {
        title: "Campaign creator",
        organisation: "GadgetKart",
        type: "BRAND_COLLAB",
        start: "2025-10-01",
        description: "Three festive sketch campaigns, 4.1M combined views.",
        location: "Remote",
      },
      {
        title: "Stand-up host",
        organisation: "Comedy Munch, Chandigarh",
        type: "EVENT",
        start: "2024-02-01",
        end: "2025-08-31",
        location: "Chandigarh",
      },
      {
        title: "Content writer",
        organisation: "Laugh Lab Agency",
        type: "AGENCY",
        start: "2022-06-01",
        end: "2024-01-31",
        location: "Delhi",
      },
    ],
    training: [
      { name: "Advanced improv", institute: "The Improv Space", year: 2023, certificate: true },
      {
        name: "Short-form video storytelling",
        institute: "YouTube Creator Academy",
        year: 2024,
        credentialUrl: "https://creatoracademy.youtube.com/verify/vk-2024",
      },
    ],
    reviews: [
      {
        rating: 5,
        text: "Vikram turned a product brief into a sketch our whole office quotes. Delivered early, every revision handled the same day.",
      },
      { rating: 5, text: "Best engagement we've had on a launch. Clear communication throughout." },
      {
        rating: 4,
        text: "Great creative. One deliverable needed a second cut, but the final was worth it.",
      },
    ],
    accent: "accent",
  },
  {
    username: "priya.eats",
    headline: "Delhi food creator · Hindi + English",
    availability: "BUSY",
    availableFrom: "2027-01-10",
    workModes: ["ON_SITE", "TRAVEL"],
    audience: {
      topCities: ["Delhi", "Gurugram", "Noida"],
      ageRange: "22–35",
      genderSplit: { female: 64, male: 36 },
    },
    work: [
      {
        kind: "REEL_LINK",
        title: "Old Delhi breakfast crawl",
        url: ig("pe_old_delhi"),
        cat: "Food",
        views: 980_000,
        likes: 72_000,
        date: "2026-08-20",
        featured: true,
      },
      {
        kind: "CAMPAIGN",
        title: "Summer menu reels",
        brand: "Chai Point Café",
        cat: "Food",
        date: "2026-05-15",
        featured: true,
        platform: "INSTAGRAM",
      },
      {
        kind: "VIDEO_LINK",
        title: "Ranking Delhi's chole bhature",
        url: yt("pe_chole"),
        cat: "Food",
        views: 410_000,
        likes: 22_000,
        date: "2026-03-08",
      },
      {
        kind: "REEL_LINK",
        title: "Home-style dal, 3 ways",
        url: ig("pe_dal"),
        cat: "Recipes",
        views: 310_000,
        likes: 25_000,
        date: "2026-01-12",
      },
    ],
    experience: [
      {
        title: "Menu launch creator",
        organisation: "Chai Point Café",
        type: "BRAND_COLLAB",
        start: "2026-04-01",
        description: "Monthly reels and a store-visit series across 6 outlets.",
      },
      {
        title: "Food columnist",
        organisation: "Delhi Bites (freelance)",
        type: "FREELANCE",
        start: "2023-01-01",
        end: "2025-12-31",
        location: "Delhi",
      },
    ],
    training: [
      {
        name: "Food photography & styling",
        institute: "Pixel Kitchen",
        year: 2022,
        certificate: true,
      },
    ],
    reviews: [
      {
        rating: 5,
        text: "Priya's reels brought a measurable lift in weekend footfall. Easy to work with.",
      },
      { rating: 5, text: "Thoughtful, on-brief, and the food looked incredible." },
    ],
    accent: "success",
  },
  {
    username: "ananya.glam",
    headline: "Beauty & bridal creator · Bengaluru",
    availability: "OPEN",
    workModes: ["ON_SITE", "REMOTE"],
    audience: {
      topCities: ["Bengaluru", "Chennai", "Hyderabad"],
      ageRange: "18–30",
      genderSplit: { female: 88, male: 12 },
    },
    work: [
      {
        kind: "REEL_LINK",
        title: "5-minute bridal glow",
        url: ig("ag_bridal_glow"),
        cat: "Beauty",
        views: 1_600_000,
        likes: 140_000,
        date: "2026-10-02",
        featured: true,
      },
      {
        kind: "CAMPAIGN",
        title: "Festive lipstick line",
        brand: "Glamour Box Cosmetics",
        cat: "Beauty",
        date: "2026-09-01",
        featured: true,
        platform: "INSTAGRAM",
      },
      {
        kind: "REEL_LINK",
        title: "Monsoon skincare routine",
        url: ig("ag_monsoon"),
        cat: "Skincare",
        views: 520_000,
        likes: 48_000,
        date: "2026-07-18",
      },
      {
        kind: "VIDEO_LINK",
        title: "Salon review: Indiranagar",
        url: yt("ag_salon"),
        cat: "Reviews",
        views: 210_000,
        likes: 11_000,
        date: "2026-02-25",
      },
      {
        kind: "CAMPAIGN",
        title: "Wedding season lookbook",
        brand: "Urban Threads",
        cat: "Fashion",
        date: "2025-11-20",
      },
      {
        kind: "REEL_LINK",
        title: "Everyday no-makeup makeup",
        url: ig("ag_nomakeup"),
        cat: "Beauty",
        views: 880_000,
        likes: 70_000,
        date: "2025-09-05",
      },
    ],
    experience: [
      {
        title: "Brand ambassador",
        organisation: "Glamour Box Cosmetics",
        type: "BRAND_COLLAB",
        start: "2026-06-01",
        location: "Bengaluru",
      },
      {
        title: "Makeup artist",
        organisation: "Freelance bridal",
        type: "FREELANCE",
        start: "2021-10-01",
        end: "2026-05-31",
        location: "Bengaluru",
        description: "120+ bridal bookings; built the audience from behind-the-scenes reels.",
      },
      {
        title: "Junior artist",
        organisation: "Lakmé Salon",
        type: "FULL_TIME",
        start: "2019-07-01",
        end: "2021-09-30",
        location: "Bengaluru",
      },
      {
        title: "Backstage team",
        organisation: "Bangalore Fashion Week",
        type: "EVENT",
        start: "2023-03-10",
        end: "2023-03-12",
      },
    ],
    training: [
      {
        name: "Professional makeup artistry",
        institute: "Lakmé Academy",
        year: 2019,
        certificate: true,
      },
      {
        name: "Skincare science basics",
        institute: "Coursera",
        year: 2024,
        credentialUrl: "https://coursera.org/verify/ag-skin-2024",
      },
      { name: "Content creator bootcamp", institute: "Meta Creators", year: 2025 },
    ],
    reviews: [
      {
        rating: 5,
        text: "Ananya's lookbook sold out two shades in a week. Professional from brief to final files.",
      },
      { rating: 4, text: "Lovely content and great reach. Timeline slipped by a day on one reel." },
      { rating: 5, text: "Exactly the audience we wanted. Would book again." },
    ],
    accent: "primary",
  },
  {
    username: "kabir.travels",
    headline: "Travel & adventure · Jaipur + the road",
    availability: "NOT_AVAILABLE",
    workModes: ["TRAVEL"],
    audience: {
      topCities: ["Jaipur", "Mumbai", "Pune"],
      ageRange: "22–38",
      genderSplit: { female: 45, male: 55 },
    },
    work: [
      {
        kind: "VIDEO_LINK",
        title: "Ladakh on a 150cc bike",
        url: yt("kt_ladakh"),
        cat: "Travel",
        views: 1_900_000,
        likes: 120_000,
        date: "2026-08-05",
        featured: true,
      },
      {
        kind: "CAMPAIGN",
        title: "Rajasthan heritage trail",
        brand: "Wanderlust Holidays",
        cat: "Travel",
        date: "2026-03-20",
        featured: true,
        platform: "YOUTUBE",
      },
      {
        kind: "REEL_LINK",
        title: "Sunrise at Nahargarh",
        url: ig("kt_nahargarh"),
        cat: "Travel",
        views: 740_000,
        likes: 61_000,
        date: "2026-01-30",
      },
    ],
    experience: [
      {
        title: "Destination storyteller",
        organisation: "Wanderlust Holidays",
        type: "BRAND_COLLAB",
        start: "2026-01-01",
        description: "Long-form YouTube series across 4 states.",
      },
      {
        title: "Trek leader",
        organisation: "Himalayan Trails",
        type: "FREELANCE",
        start: "2020-04-01",
        end: "2025-12-31",
      },
    ],
    training: [
      {
        name: "Wilderness first responder",
        institute: "NOLS India",
        year: 2021,
        certificate: true,
      },
      {
        name: "Drone pilot (remote pilot certificate)",
        institute: "DGCA",
        year: 2023,
        credentialUrl: "https://digitalsky.dgca.gov.in/verify/kt-rpc",
      },
    ],
    reviews: [{ rating: 5, text: "Kabir's series doubled enquiries for our Rajasthan packages." }],
    accent: "info",
  },
  {
    username: "aisha.learns",
    headline: "Study & productivity · Hindi + English explainers",
    availability: "OPEN",
    workModes: ["REMOTE"],
    audience: {
      topCities: ["Lucknow", "Kanpur", "Patna"],
      ageRange: "16–24",
      genderSplit: { female: 57, male: 43 },
    },
    work: [
      {
        kind: "VIDEO_LINK",
        title: "How I plan a study week",
        url: yt("al_study_week"),
        cat: "Education",
        views: 560_000,
        likes: 39_000,
        date: "2026-06-12",
        featured: true,
      },
      {
        kind: "REEL_LINK",
        title: "Pomodoro that actually works",
        url: ig("al_pomodoro"),
        cat: "Productivity",
        views: 420_000,
        likes: 35_000,
        date: "2026-04-03",
      },
      {
        kind: "CAMPAIGN",
        title: "Laptop for students",
        brand: "GadgetKart",
        cat: "Tech",
        date: "2026-02-14",
        platform: "YOUTUBE",
      },
      {
        kind: "REEL_LINK",
        title: "Notes app comparison",
        url: ig("al_notes"),
        cat: "Tech",
        views: 180_000,
        likes: 14_000,
        date: "2025-12-01",
      },
    ],
    experience: [
      {
        title: "Education partner",
        organisation: "GadgetKart",
        type: "BRAND_COLLAB",
        start: "2026-02-01",
        end: "2026-05-31",
      },
      {
        title: "Teaching assistant",
        organisation: "Lucknow University",
        type: "FULL_TIME",
        start: "2023-08-01",
        end: "2025-06-30",
        location: "Lucknow",
      },
    ],
    training: [
      {
        name: "Learning how to learn",
        institute: "Coursera",
        year: 2022,
        credentialUrl: "https://coursera.org/verify/al-lhtl",
      },
    ],
    reviews: [
      { rating: 4, text: "Clear, honest review that our student audience trusted." },
      { rating: 5, text: "Aisha explains products better than our own copy does." },
    ],
    accent: "primary",
  },
];

/** The "almost empty" portfolio: headline only, nothing else. */
const SPARSE_USERNAME = "meera.styles";

/** Accepted connections among the seeded creators (by username pairs). */
const CONNECTIONS: [string, string][] = [
  ["vikram.laughs", "priya.eats"],
  ["vikram.laughs", "ananya.glam"],
  ["vikram.laughs", "aisha.learns"],
  ["priya.eats", "ananya.glam"],
  ["priya.eats", "kabir.travels"],
  ["ananya.glam", "kabir.travels"],
  ["ananya.glam", "aisha.learns"],
  ["kabir.travels", "aisha.learns"],
];

// ---------------------------------------------------------------------------------------------
// Images (same pipeline as the media worker, so the public URLs are real)
// ---------------------------------------------------------------------------------------------

/** Text inside an SVG is XML: a raw `&` in "Food & styling" breaks the parser. */
const xml = (text: string) =>
  text.replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" })[c] ?? c,
  );

function thumbnailSvg(title: string, seed: number): Promise<Buffer> {
  const hue = (seed * 53) % 360;
  const words = title.split(" ").slice(0, 3).join(" ");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="750">
    <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="hsl(${hue},65%,52%)"/><stop offset="1" stop-color="hsl(${(hue + 50) % 360},65%,34%)"/>
    </linearGradient></defs>
    <rect width="100%" height="100%" fill="url(#g)"/>
    <circle cx="600" cy="375" r="86" fill="rgba(255,255,255,0.18)"/>
    <polygon points="575,330 575,420 655,375" fill="white"/>
    <text x="60" y="690" font-family="Arial, sans-serif" font-weight="700" font-size="54" fill="white">${xml(words)}</text></svg>`;
  return sharp(Buffer.from(svg)).png().toBuffer();
}

function certificateSvg(name: string, institute: string, seed: number): Promise<Buffer> {
  const hue = (seed * 71) % 360;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="850">
    <rect width="100%" height="100%" fill="#fffdf7"/>
    <rect x="40" y="40" width="1120" height="770" fill="none" stroke="hsl(${hue},45%,45%)" stroke-width="10"/>
    <text x="600" y="300" text-anchor="middle" font-family="Georgia, serif" font-size="40" fill="#555">Certificate of completion</text>
    <text x="600" y="420" text-anchor="middle" font-family="Georgia, serif" font-weight="700" font-size="60" fill="#222">${xml(name)}</text>
    <text x="600" y="520" text-anchor="middle" font-family="Georgia, serif" font-size="36" fill="#666">${xml(institute)}</text></svg>`;
  return sharp(Buffer.from(svg)).png().toBuffer();
}

async function storeImage(
  prisma: PrismaClient,
  ownerId: string,
  purpose: MediaPurpose,
  input: Buffer,
): Promise<string> {
  const processed = await processImage(input, purpose);
  const mimeType = `image/${processed.original.format === "jpg" ? "jpeg" : processed.original.format}`;
  const media = await prisma.mediaFile.create({
    data: {
      ownerId,
      purpose,
      key: `${TAG}/pending/${randomUUID()}`,
      mimeType,
      sizeBytes: input.length,
      status: "PENDING",
    },
  });
  const ref = { id: media.id, ownerId, purpose, isPrivate: false };
  const variants: Record<string, { key: string; width: number; height: number }> = {};
  for (const v of processed.variants) {
    const key = variantKey(ref, v.name);
    await s3.send(
      new PutObjectCommand({
        Bucket: bucket,
        Key: key,
        Body: v.buffer,
        ContentType: "image/webp",
        CacheControl: "public, max-age=31536000, immutable",
      }),
    );
    variants[v.name] = { key, width: v.width, height: v.height };
  }
  await prisma.mediaFile.update({
    where: { id: media.id },
    data: {
      key: originalKey(ownerId, purpose, media.id, mimeType),
      width: processed.original.width,
      height: processed.original.height,
      status: "READY",
      variants,
    },
  });
  return media.id;
}

/** Removes this script's previous rows for a creator, including their MinIO objects. */
async function clearPortfolio(
  prisma: PrismaClient,
  creatorId: string,
  userId: string,
): Promise<void> {
  const media = await prisma.mediaFile.findMany({
    where: { ownerId: userId, purpose: { in: ["CERTIFICATE", "LOGO"] } },
    select: { id: true, variants: true },
  });
  const thumbs = await prisma.creatorSample.findMany({
    where: {
      creatorId,
      kind: { in: ["REEL_LINK", "VIDEO_LINK", "CAMPAIGN"] },
      thumbnailMediaId: { not: null },
    },
    select: { thumbnail: { select: { id: true, variants: true } } },
  });
  const doomed = [...media, ...thumbs.flatMap((t) => (t.thumbnail ? [t.thumbnail] : []))];
  const keys = doomed.flatMap((m) =>
    Object.values((m.variants as Record<string, { key: string }> | null) ?? {}).map((v) => ({
      Key: v.key,
    })),
  );
  if (keys.length)
    await s3.send(new DeleteObjectsCommand({ Bucket: bucket, Delete: { Objects: keys } }));

  await prisma.$transaction([
    prisma.creatorSample.deleteMany({
      where: { creatorId, kind: { in: ["REEL_LINK", "VIDEO_LINK", "CAMPAIGN"] } },
    }),
    prisma.creatorExperience.deleteMany({ where: { creatorId } }),
    prisma.creatorTraining.deleteMany({ where: { creatorId } }),
    prisma.contractReview.deleteMany({ where: { creatorId } }),
    prisma.connection.deleteMany({
      where: { OR: [{ requesterId: userId }, { addresseeId: userId }] },
    }),
    prisma.mediaFile.deleteMany({ where: { id: { in: doomed.map((m) => m.id) } } }),
  ]);
}

// ---------------------------------------------------------------------------------------------

async function seedOne(prisma: PrismaClient, p: Portfolio, index: number): Promise<string> {
  const creator = await prisma.creatorProfile.findUnique({
    where: { username: p.username },
    include: { samples: { orderBy: { order: "asc" } } },
  });
  if (!creator) throw new Error(`creator ${p.username} not found: run db:import:creators first`);
  await clearPortfolio(prisma, creator.id, creator.userId);

  // Hero / about. Existing IMAGE samples stay; the first one becomes featured if there is room.
  await prisma.creatorProfile.update({
    where: { id: creator.id },
    data: {
      headline: p.headline,
      availability: p.availability,
      availableFrom: p.availableFrom ? new Date(`${p.availableFrom}T00:00:00Z`) : null,
      workModes: p.workModes,
      audience: p.audience,
    },
  });
  await prisma.portfolioSettings.upsert({
    where: { creatorId: creator.id },
    create: { creatorId: creator.id, sections: DEFAULT_PORTFOLIO_SECTIONS, themeAccent: p.accent },
    update: {
      sections: DEFAULT_PORTFOLIO_SECTIONS,
      themeAccent: p.accent,
      showClientNames: true,
      showFollowerCounts: true,
    },
  });

  // Completed projects, for reviews and for linking campaign items to a real client.
  const completed = await prisma.contract.findMany({
    where: { creatorId: creator.id, status: { in: ["APPROVED", "PAYOUT_PENDING", "PAID_OUT"] } },
    include: { business: { select: { id: true, businessName: true } } },
    orderBy: { updatedAt: "desc" },
  });

  // Work items: existing image samples keep their order; new link/campaign items follow.
  const imageSamples = creator.samples.filter((s) => s.kind === "IMAGE");
  await prisma.creatorSample.updateMany({
    where: { creatorId: creator.id },
    data: { isFeatured: false },
  });
  let order = imageSamples.length;
  let featuredLeft = 3;
  const data: Prisma.CreatorSampleUncheckedCreateInput[] = [];
  for (const [i, w] of p.work.entries()) {
    const featured = Boolean(w.featured) && featuredLeft > 0;
    if (featured) featuredLeft -= 1;
    const thumbnailMediaId = await storeImage(
      prisma,
      creator.userId,
      "SAMPLE",
      await thumbnailSvg(w.title, index * 10 + i),
    );
    const linkedContract =
      w.kind === "CAMPAIGN"
        ? completed.find((c) => c.business.businessName === w.brand)
        : undefined;
    data.push({
      creatorId: creator.id,
      kind: w.kind,
      title: w.title,
      brandName: w.kind === "CAMPAIGN" ? w.brand : (w.brand ?? null),
      category: w.cat,
      url: w.kind === "CAMPAIGN" ? null : w.url,
      platform:
        w.kind === "CAMPAIGN"
          ? (w.platform ?? null)
          : w.url.includes("youtube")
            ? "YOUTUBE"
            : "INSTAGRAM",
      thumbnailMediaId,
      metrics: w.kind === "CAMPAIGN" ? undefined : { views: w.views, likes: w.likes },
      publishedAt: new Date(`${w.date}T00:00:00Z`),
      isFeatured: featured,
      contractId: linkedContract?.id ?? null,
      order: order++,
    });
  }
  await prisma.creatorSample.createMany({ data });

  // Experience / training.
  await prisma.creatorExperience.createMany({
    data: p.experience.map((e, i) => ({
      creatorId: creator.id,
      title: e.title,
      organisation: e.organisation,
      type: e.type,
      startDate: new Date(`${e.start}T00:00:00Z`),
      endDate: e.end ? new Date(`${e.end}T00:00:00Z`) : null,
      isCurrent: !e.end,
      location: e.location ?? null,
      description: e.description ?? null,
      order: i,
    })),
  });
  for (const [i, t] of p.training.entries()) {
    const certificateMediaId = t.certificate
      ? await storeImage(
          prisma,
          creator.userId,
          "CERTIFICATE",
          await certificateSvg(t.name, t.institute, index * 10 + i),
        )
      : null;
    await prisma.creatorTraining.create({
      data: {
        creatorId: creator.id,
        name: t.name,
        institute: t.institute,
        year: t.year,
        credentialUrl: t.credentialUrl ?? null,
        certificateMediaId,
        order: i,
      },
    });
  }

  // Reviews: one per completed contract, newest first, as many as the content provides.
  const reviewRows = completed.slice(0, p.reviews.length).map((c, i) => ({
    contractId: c.id,
    creatorId: creator.id,
    businessId: c.business.id,
    rating: p.reviews[i]!.rating,
    text: p.reviews[i]!.text,
    createdAt: new Date(c.updatedAt.getTime() + 86_400_000),
  }));
  if (reviewRows.length) await prisma.contractReview.createMany({ data: reviewRows });

  return creator.userId;
}

async function main(): Promise<void> {
  const prisma = createScriptClient();
  const redis = new Redis(env("REDIS_URL"));
  const appUrl = env("APP_URL", "http://localhost:3000").replace(/\/+$/, "");
  try {
    const userIds = new Map<string, string>();
    for (const [i, p] of PORTFOLIOS.entries()) {
      userIds.set(p.username, await seedOne(prisma, p, i));
      await redis.del(`cache:${CacheKeys.publicCreator(p.username)}`);
      console.log(
        `  ✓ ${p.username.padEnd(16)} ${p.work.length} work · ${p.experience.length} exp · ${p.training.length} training · ${p.reviews.length} reviews`,
      );
    }

    // Connections among them, accepted a while ago.
    const rows = CONNECTIONS.flatMap(([a, b]) => {
      const requesterId = userIds.get(a);
      const addresseeId = userIds.get(b);
      return requesterId && addresseeId
        ? [
            {
              requesterId,
              addresseeId,
              status: "ACCEPTED" as const,
              respondedAt: new Date(Date.now() - 20 * 86_400_000),
            },
          ]
        : [];
    });
    await prisma.connection.createMany({ data: rows, skipDuplicates: true });
    for (const p of PORTFOLIOS) await redis.del(`cache:${CacheKeys.publicCreator(p.username)}`);

    // The sparse one: a headline and nothing else, so the editor's score has work to do.
    const sparse = await prisma.creatorProfile.findUnique({ where: { username: SPARSE_USERNAME } });
    if (sparse) {
      await clearPortfolio(prisma, sparse.id, sparse.userId);
      await prisma.creatorProfile.update({
        where: { id: sparse.id },
        data: {
          headline: "Fashion creator · Mumbai",
          availability: "OPEN",
          workModes: [],
          audience: Prisma.JsonNull,
        },
      });
      await redis.del(`cache:${CacheKeys.publicCreator(SPARSE_USERNAME)}`);
      console.log(`  ✓ ${SPARSE_USERNAME.padEnd(16)} almost empty (headline only)`);
    }

    console.log("\nPublic portfolios:");
    for (const p of [...PORTFOLIOS.map((x) => x.username), SPARSE_USERNAME])
      console.log(`  ${appUrl}/c/${p}`);
  } finally {
    redis.disconnect();
    await prisma.$disconnect();
  }
}

main().catch((err: unknown) => {
  console.error(err);
  process.exitCode = 1;
});
