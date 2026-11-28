/**
 * LOCAL ONLY: 20 sample creators so the web app has data to show.
 *   pnpm db:seed && pnpm db:seed:dev
 * Idempotent (upserts by phone/username). Refuses to run when NODE_ENV=production.
 * The sample profiles have no avatar, so they are forced ACTIVE here; a real profile needs an
 * avatar to go public.
 */
import { type Deliverable, type Platform, PrismaClient } from "@prisma/client";
import { seed } from "./seed";

const NAMES = [
  "Aarav Mehta",
  "Diya Kapoor",
  "Kabir Singh",
  "Ananya Rao",
  "Vihaan Gupta",
  "Isha Verma",
  "Arjun Nair",
  "Meera Iyer",
  "Rohan Das",
  "Saanvi Joshi",
  "Aditya Malhotra",
  "Kiara Sethi",
  "Reyansh Bhatia",
  "Tara Menon",
  "Vivaan Arora",
  "Myra Chawla",
  "Ayaan Khanna",
  "Navya Reddy",
  "Shaurya Kohli",
  "Zara Qureshi",
];

const PLATFORM_URL: Record<string, (h: string) => string> = {
  INSTAGRAM: (h) => `https://instagram.com/${h}`,
  YOUTUBE: (h) => `https://youtube.com/@${h}`,
};

function pick<T>(list: T[], i: number): T {
  return list[i % list.length]!;
}

async function main(): Promise<void> {
  if (process.env.NODE_ENV === "production") {
    throw new Error("seed-dev refuses to run in production");
  }
  const prisma = new PrismaClient();
  try {
    await seed(prisma);
    const [cities, types, categories] = await Promise.all([
      prisma.city.findMany({ orderBy: { sortOrder: "asc" } }),
      prisma.creatorType.findMany({ orderBy: { sortOrder: "asc" } }),
      prisma.category.findMany({ orderBy: { sortOrder: "asc" } }),
    ]);

    for (const [i, name] of NAMES.entries()) {
      const phone = `+9180000000${String(i + 1).padStart(2, "0")}`;
      const username = `${name.toLowerCase().replace(/\s+/g, ".")}`;
      const followersIg = 5_000 + ((i * 37_919) % 480_000);
      const followersYt = i % 3 === 0 ? 2_000 + ((i * 12_345) % 150_000) : 0;

      const user = await prisma.user.upsert({
        where: { phone },
        create: { phone, name, roles: ["CREATOR"], activeRole: "CREATOR" },
        update: {},
      });
      const profile = await prisma.creatorProfile.upsert({
        where: { userId: user.id },
        create: { userId: user.id, username },
        update: {},
      });

      await prisma.$transaction([
        prisma.creatorPlatform.deleteMany({ where: { creatorId: profile.id } }),
        prisma.creatorRate.deleteMany({ where: { creatorId: profile.id } }),
        prisma.creatorProfileType.deleteMany({ where: { creatorId: profile.id } }),
        prisma.creatorProfileCategory.deleteMany({ where: { creatorId: profile.id } }),
      ]);

      const platforms: { platform: Platform; followers: number }[] = [
        { platform: "INSTAGRAM", followers: followersIg },
        ...(followersYt ? [{ platform: "YOUTUBE" as Platform, followers: followersYt }] : []),
      ];
      const handle = username.replace(/\./g, "_");
      await prisma.creatorPlatform.createMany({
        data: platforms.map((p, j) => ({
          creatorId: profile.id,
          platform: p.platform,
          handle,
          url: PLATFORM_URL[p.platform]!(handle),
          followers: p.followers,
          isPrimary: j === 0,
        })),
      });
      const rates: { deliverable: Deliverable; pricePaise: number }[] = [
        { deliverable: "INSTA_REEL", pricePaise: Math.round(followersIg / 10) * 100 + 50_000 },
        { deliverable: "INSTA_STORY", pricePaise: Math.round(followersIg / 40) * 100 + 20_000 },
        { deliverable: "STORE_VISIT", pricePaise: 300_000 + i * 10_000 },
      ];
      await prisma.creatorRate.createMany({
        data: rates.map((r, order) => ({ creatorId: profile.id, ...r, order })),
      });
      await prisma.creatorProfileType.createMany({
        data: [pick(types, i), pick(types, i + 4)]
          .filter((t, j, all) => all.findIndex((x) => x.id === t.id) === j)
          .map((t) => ({ creatorId: profile.id, creatorTypeId: t.id })),
      });
      await prisma.creatorProfileCategory.createMany({
        data: [{ creatorId: profile.id, categoryId: pick(categories, i).id }],
      });

      await prisma.creatorProfile.update({
        where: { id: profile.id },
        data: {
          displayName: name,
          bio: `${pick(types, i).name} sharing ${pick(categories, i).name.toLowerCase()} content from ${pick(cities, i).name}.`,
          cityId: pick(cities, i).id,
          languages: i % 2 ? ["hi", "en"] : ["en", "hi", "pa"],
          status: "ACTIVE",
          onboardingStep: 6,
          onboardingCompletedAt: new Date(),
          verificationStatus: i % 4 === 0 ? "VERIFIED" : i % 4 === 1 ? "PENDING" : "NONE",
          totalFollowers: platforms.reduce((sum, p) => sum + p.followers, 0),
          completionPercent: 56,
        },
      });
    }
    // eslint-disable-next-line no-console
    console.log(`Dev seed complete: ${NAMES.length} sample creators (phones +918000000001…20)`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err: unknown) => {
  // eslint-disable-next-line no-console
  console.error(err);
  process.exit(1);
});
