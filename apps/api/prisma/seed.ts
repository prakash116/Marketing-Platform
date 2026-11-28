/**
 * Idempotent seed: safe to run any number of times (everything is an upsert).
 * - Lookup tables: code is the source of truth, so names/order are updated on re-run.
 * - Settings: created once, never overwritten (admins may change them at runtime).
 */
import { type Prisma, PrismaClient } from "@prisma/client";
import { slugify } from "../src/common/utils/slug";

export const SETTINGS: Record<string, Prisma.InputJsonValue> = {
  gst_percent: 18,
  business_commission_percent: 10,
  creator_commission_percent: 10,
  tds_percent: 1,
  invoice_prefix: "AUR",
};

export const CREATOR_TYPES = [
  "Content Creator",
  "Food Blogger",
  "Chef",
  "Traveller/Tourist",
  "Video Editor",
  "Photographer",
  "Actor/Actress",
  "Model",
  "Anchor",
  "UGC Creator",
  "Other",
];

export const CATEGORIES = [
  "Food & Restaurants",
  "Beauty & Salon",
  "Fitness & Gym",
  "Fashion",
  "Education & Coaching",
  "Health & Clinics",
  "Retail",
  "Travel",
  "Tech",
  "Other",
];

export const CITIES: { name: string; state: string }[] = [
  { name: "Delhi", state: "Delhi" },
  { name: "New Delhi", state: "Delhi" },
  { name: "Noida", state: "Uttar Pradesh" },
  { name: "Gurugram", state: "Haryana" },
  { name: "Ghaziabad", state: "Uttar Pradesh" },
  { name: "Faridabad", state: "Haryana" },
  { name: "Mumbai", state: "Maharashtra" },
  { name: "Bengaluru", state: "Karnataka" },
  { name: "Pune", state: "Maharashtra" },
  { name: "Hyderabad", state: "Telangana" },
  { name: "Jaipur", state: "Rajasthan" },
  { name: "Lucknow", state: "Uttar Pradesh" },
  { name: "Chandigarh", state: "Chandigarh" },
];

export async function seed(prisma: PrismaClient): Promise<Record<string, number>> {
  await prisma.$transaction(async (tx) => {
    for (const [key, value] of Object.entries(SETTINGS)) {
      await tx.setting.upsert({ where: { key }, create: { key, value }, update: {} });
    }

    for (const [sortOrder, name] of CREATOR_TYPES.entries()) {
      const slug = slugify(name);
      await tx.creatorType.upsert({
        where: { slug },
        create: { slug, name, sortOrder },
        update: { name, sortOrder },
      });
    }

    for (const [sortOrder, name] of CATEGORIES.entries()) {
      const slug = slugify(name);
      await tx.category.upsert({
        where: { slug },
        create: { slug, name, sortOrder },
        update: { name, sortOrder },
      });
    }

    for (const [sortOrder, city] of CITIES.entries()) {
      const slug = slugify(city.name);
      await tx.city.upsert({
        where: { slug },
        create: { slug, ...city, sortOrder },
        update: { ...city, sortOrder },
      });
    }
  });

  return {
    settings: await prisma.setting.count(),
    creatorTypes: await prisma.creatorType.count(),
    categories: await prisma.category.count(),
    cities: await prisma.city.count(),
  };
}

async function main(): Promise<void> {
  const prisma = new PrismaClient();
  try {
    const counts = await seed(prisma);
    // eslint-disable-next-line no-console
    console.log("Seed complete:", counts);
  } finally {
    await prisma.$disconnect();
  }
}

if (require.main === module) {
  main().catch((err: unknown) => {
    // eslint-disable-next-line no-console
    console.error(err);
    process.exit(1);
  });
}
