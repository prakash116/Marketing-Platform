/**
 * LOCAL ONLY: 20 sample creators, 2 businesses, jobs/applications/contracts across every
 * status, chat, payments, payouts and notifications — so the web app (and anyone exercising
 * the creator dashboard by hand) has real-looking data to show.
 *   pnpm db:seed && pnpm db:seed:dev
 * Idempotent (upserts by phone/username; the jobs/contracts section clears and rebuilds its
 * own rows on every run so re-seeding never duplicates them). Refuses to run when
 * NODE_ENV=production.
 * The sample profiles are forced ACTIVE here; a real profile needs an avatar to go public.
 * The first FEATURED_CREATORS get a generated portrait (stored through the media pipeline, so
 * MinIO must be up) so the landing page's featured row has photos.
 */
import {
  computePaymentBreakdown,
  computePayoutBreakdown,
  jobSlug,
  maskContactDetails,
  NotificationType,
  slugifyBusinessName,
} from "@aurevia/shared";
import {
  type ApplicationStatus,
  type BusinessAccountType,
  type ContractStatus,
  type Deliverable,
  type JobStatus,
  type Platform,
  Prisma,
  PrismaClient,
  type VerificationStatus,
} from "@prisma/client";
import { createScriptClient } from "./client";
import { ensureConversation } from "../src/modules/jobs/ensure-conversation";
import { portraitSvg, storeImage } from "./seed-images";
import { seed, seedAdmin, SETTINGS } from "./seed";

const RATES = {
  gstPercent: SETTINGS.gst_percent as number,
  platformFeePercent: SETTINGS.business_commission_percent as number,
  creatorCommissionPercent: SETTINGS.creator_commission_percent as number,
  tdsPercent: SETTINGS.tds_percent as number,
};

/** The 3 generic OTP_TEST_PHONES already documented in the README keep their role (a blank
 *  new user, a second blank new user, and the admin). These are new, dedicated to this dev
 *  seed's story so `pnpm db:seed:dev` prints logins that actually show something. */
export const BUSINESS_1_PHONE = "+919900000001";
export const BUSINESS_2_PHONE = "+919900000002";
export const HERO_CREATOR_PHONE = "+918000000001";

/** How many sample creators get a portrait (the landing page features up to 8). */
const FEATURED_CREATORS = 8;
const SEED_TAG = "seed-dev";

const TESTIMONIALS: {
  name: string;
  role: string;
  business: string;
  city: string;
  quote: string;
  rating: number;
}[] = [
  {
    name: "Rhea Kapoor",
    role: "Owner",
    business: "Spice Route Kitchen",
    city: "Jaipur",
    quote:
      "Two food reels from a local creator and our weekend tables were full. Paying by UPI and getting a GST invoice made it easy to expense.",
    rating: 5,
  },
  {
    name: "Imran Shaikh",
    role: "Founder",
    business: "FitNation Gym",
    city: "Pune",
    quote:
      "We shortlisted five fitness creators in an evening and hired two. The brief, chat and delivery all stayed in one thread.",
    rating: 5,
  },
  {
    name: "Dr. Neha Bansal",
    role: "Director",
    business: "Smile Dental Clinic",
    city: "Delhi NCR",
    quote:
      "Verified creators mattered to us. The content was tasteful and the review step meant nothing went live without our approval.",
    rating: 5,
  },
  {
    name: "Karan Mehra",
    role: "Marketing lead",
    business: "Bloom Salon & Spa",
    city: "Bengaluru",
    quote:
      "₹8,000 for a reel that brought 40 new bookings. We now run a creator campaign every month from Aurevia.",
    rating: 5,
  },
  {
    name: "Sunita Rao",
    role: "Co-founder",
    business: "Nimbus D2C",
    city: "Hyderabad",
    quote:
      "Offers with a fixed price and a deliver-by date keep everyone honest. No more chasing creators on WhatsApp.",
    rating: 4,
  },
  {
    name: "Arvind Pillai",
    role: "Academic head",
    business: "BrightPath Coaching",
    city: "Chennai",
    quote:
      "Education creators in our city, with audience numbers we could check. Three days from brief to the first video.",
    rating: 5,
  },
];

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
  const prisma = createScriptClient();
  try {
    await seed(prisma);
    const [cities, types, categories] = await Promise.all([
      prisma.city.findMany({ orderBy: { sortOrder: "asc" } }),
      prisma.creatorType.findMany({ orderBy: { sortOrder: "asc" } }),
      prisma.category.findMany({ orderBy: { sortOrder: "asc" } }),
    ]);
    const creators: { id: string; userId: string; name: string }[] = [];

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
      // A portrait for the featured creators, created once (re-runs keep the existing file).
      const avatarMediaId =
        i < FEATURED_CREATORS && !profile.avatarMediaId
          ? await storeImage(prisma, user.id, "AVATAR", await portraitSvg(name, i + 1), SEED_TAG)
          : profile.avatarMediaId;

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
          avatarMediaId,
        },
      });
      creators.push({ id: profile.id, userId: user.id, name });
    }

    const adminId = await seedAdmin(prisma, process.env.SEED_ADMIN_PHONE ?? "+919999999993");
    const logins = await seedBusinessesAndJobs(prisma, { creators, cities, categories, adminId });
    await seedTestimonials(prisma, adminId);

    // eslint-disable-next-line no-console
    console.log(`Dev seed complete: ${NAMES.length} sample creators (phones +918000000001…20)`);
    // eslint-disable-next-line no-console
    console.log("\nTest logins (OTP code: " + (process.env.OTP_STATIC_CODE ?? "123456") + "):");
    for (const line of logins) {
      // eslint-disable-next-line no-console
      console.log(`  ${line.role.padEnd(10)} ${line.phone.padEnd(18)} ${line.note}`);
    }
  } finally {
    await prisma.$disconnect();
  }
}

/** Landing page quotes: rebuilt on every run; existing portraits are reused in order. */
async function seedTestimonials(prisma: PrismaClient, ownerId: string): Promise<void> {
  const existing = await prisma.testimonial.findMany({
    orderBy: { order: "asc" },
    select: { avatarMediaId: true },
  });
  await prisma.testimonial.deleteMany({});
  const avatars = existing.map((t) => t.avatarMediaId).filter((id): id is string => !!id);
  for (const [i, t] of TESTIMONIALS.entries()) {
    const avatarMediaId =
      avatars[i] ??
      (await storeImage(prisma, ownerId, "AVATAR", await portraitSvg(t.name, 40 + i), SEED_TAG));
    await prisma.testimonial.create({
      data: { ...t, avatarMediaId, order: i, isSample: true },
    });
  }
}

type City = { id: string; name: string };
type Category = { id: string; name: string };

type BusinessSpec = {
  phone: string;
  name: string;
  accountType: BusinessAccountType;
  categoryName: string;
  cityIndex: number;
  verification: VerificationStatus;
  tagline: string;
  about: string;
  /** Left half-way through the wizard: DRAFT, no slug, no public page. */
  incomplete?: boolean;
  /** Deleted 5 days ago: still inside the 30-day restore window. */
  softDeleted?: boolean;
};

type SeededBusiness = {
  id: string;
  userId: string;
  businessName: string | null;
  slug: string | null;
  spec: BusinessSpec;
};

/** 6 businesses: 2 agencies, mixed verification, one mid-onboarding, one soft-deleted. */
const BUSINESS_SPECS: BusinessSpec[] = [
  {
    phone: BUSINESS_1_PHONE,
    name: "Spice Route Kitchen",
    accountType: "BUSINESS",
    categoryName: "Food & Restaurants",
    cityIndex: 0,
    verification: "VERIFIED",
    tagline: "Regional Indian plates, slow-cooked",
    about:
      "A 60-cover restaurant serving regional Indian food from six states. We work with food creators on menu launches and festival specials.",
  },
  {
    phone: BUSINESS_2_PHONE,
    name: "Glow Beauty Studio",
    accountType: "BUSINESS",
    categoryName: "Beauty & Salon",
    cityIndex: 1,
    verification: "PENDING",
    tagline: "Bridal, skin and spa under one roof",
    about:
      "A family-run salon and spa known for bridal makeovers. We hire beauty creators for reels, tutorials and studio visits.",
  },
  {
    phone: "+919900000003",
    name: "Pixel & Pepper Media",
    accountType: "AGENCY",
    categoryName: "Fashion",
    cityIndex: 6,
    verification: "VERIFIED",
    tagline: "Creator campaigns for D2C brands",
    about:
      "An influencer agency running creator campaigns for fashion and lifestyle brands across India.",
  },
  {
    phone: "+919900000004",
    name: "Northstar Influence Co",
    accountType: "AGENCY",
    categoryName: "Fitness & Gym",
    cityIndex: 7,
    verification: "NONE",
    tagline: "Fitness and wellness creator collabs",
    about: "A boutique agency pairing gyms and wellness brands with local fitness creators.",
  },
  {
    phone: "+919900000005",
    name: "Chai Corner Cafe",
    accountType: "BUSINESS",
    categoryName: "Food & Restaurants",
    cityIndex: 2,
    verification: "NONE",
    tagline: "",
    about: "",
    incomplete: true,
  },
  {
    phone: "+919900000006",
    name: "Urban Threads Boutique",
    accountType: "BUSINESS",
    categoryName: "Fashion",
    cityIndex: 3,
    verification: "REJECTED",
    tagline: "Handloom, made modern",
    about: "A small boutique selling handloom-based everyday wear.",
    softDeleted: true,
  },
];

async function upsertBusiness(
  prisma: PrismaClient,
  spec: BusinessSpec,
  ctx: { cityId: string; categoryId: string | null; deletedAt: Date | null; index: number },
): Promise<SeededBusiness> {
  const user = await prisma.user.upsert({
    where: { phone: spec.phone },
    create: { phone: spec.phone, name: spec.name, roles: ["BUSINESS"], activeRole: "BUSINESS" },
    update: {},
  });
  const city = await prisma.city.findUniqueOrThrow({ where: { id: ctx.cityId } });
  const slug = spec.incomplete ? null : slugifyBusinessName(spec.name);
  const complete: Prisma.BusinessProfileUncheckedUpdateInput = spec.incomplete
    ? {
        slug: null,
        status: "DRAFT",
        onboardingStep: 2,
        onboardingCompletedAt: null,
        completionPercent: 30,
        tagline: null,
        about: null,
        website: null,
        socials: Prisma.DbNull,
        legalName: null,
        gstin: null,
        billingAddress: Prisma.DbNull,
        invoiceEmail: null,
        addressLine: null,
      }
    : {
        slug,
        status: "ACTIVE",
        onboardingStep: 5,
        onboardingCompletedAt: new Date(),
        completionPercent: 100,
        tagline: spec.tagline,
        about: spec.about,
        website: `https://${slug}.example.in`,
        socials: { instagram: slug!.replace(/-/g, "") } satisfies Prisma.InputJsonValue,
        foundedYear: 2012 + ctx.index,
        teamSize: spec.accountType === "AGENCY" ? "T11_50" : "T2_10",
        languages: ["en", "hi"],
        // Private billing fields: invoices only, never on public routes.
        legalName: `${spec.name} Pvt Ltd`,
        gstin: `07AABCS${String(1000 + ctx.index)}Q1Z${ctx.index}`,
        billingAddress: {
          line1: `${12 + ctx.index}, Market Road`,
          city: city.name,
          state: city.state,
          pincode: String(110001 + ctx.index),
        } satisfies Prisma.InputJsonValue,
        invoiceEmail: `accounts@${slug}.example.in`,
        addressLine: `${12 + ctx.index}, Market Road, ${city.name}`,
      };
  const shared = {
    businessName: spec.name,
    accountType: spec.accountType,
    categoryId: ctx.categoryId,
    cityId: ctx.cityId,
    state: city.state,
    verificationStatus: spec.verification,
    deletedAt: ctx.deletedAt,
    deleteReason: ctx.deletedAt ? "Pausing marketing for now" : null,
    anonymizedAt: null,
    ...complete,
  };
  const profile = await prisma.businessProfile.upsert({
    where: { userId: user.id },
    create: { ...(shared as Prisma.BusinessProfileUncheckedCreateInput), userId: user.id },
    update: shared,
  });
  return {
    id: profile.id,
    userId: user.id,
    businessName: profile.businessName,
    slug: profile.slug,
    spec,
  };
}

/**
 * 2 businesses, 6 open jobs between them, applications/invites in every status, a
 * conversation with a couple of messages for every one of those, and one contract per
 * `ContractStatus` (minus `PAYOUT_PENDING`, which — per `admin-payments.service.ts` — is only
 * ever a transient step inside a single transaction, never a state a real contract rests in).
 * Clears and rebuilds its own rows every run, so re-seeding is idempotent.
 */
async function seedBusinessesAndJobs(
  prisma: PrismaClient,
  deps: {
    creators: { id: string; userId: string; name: string }[];
    cities: City[];
    categories: Category[];
    adminId: string;
  },
): Promise<{ role: string; phone: string; note: string }[]> {
  const { creators, cities, categories, adminId } = deps;
  const city = (i: number) => pick(cities, i).id;

  const now = Date.now();
  const days = (n: number) => new Date(now + n * 86_400_000);
  const categoryId = (name: string) => categories.find((c) => c.name === name)?.id;

  const businesses: SeededBusiness[] = [];
  for (const [i, spec] of BUSINESS_SPECS.entries()) {
    businesses.push(
      await upsertBusiness(prisma, spec, {
        cityId: city(spec.cityIndex),
        categoryId: categoryId(spec.categoryName) ?? null,
        deletedAt: spec.softDeleted ? days(-5) : null,
        index: i,
      }),
    );
  }
  const [business1, business2, agency1, agency2] = businesses as [
    SeededBusiness,
    SeededBusiness,
    SeededBusiness,
    SeededBusiness,
    ...SeededBusiness[],
  ];
  const businessIds = businesses.map((b) => b.id);
  const businessUserIds = businesses.map((b) => b.userId);

  // Rebuild from scratch: Conversation->Job is onDelete:SetNull (not cascade), so it has to be
  // cleared explicitly or old rows would pile up, null-jobId, on every re-seed. Offer contracts
  // have no job, so contracts and offers are cleared by business too.
  await prisma.conversation.deleteMany({ where: { businessId: { in: businessIds } } });
  await prisma.contract.deleteMany({ where: { businessId: { in: businessIds } } });
  await prisma.offer.deleteMany({ where: { businessId: { in: businessIds } } });
  await prisma.shortlist.deleteMany({ where: { businessId: { in: businessIds } } });
  await prisma.job.deleteMany({ where: { businessId: { in: businessIds } } });
  await prisma.connection.deleteMany({
    where: {
      OR: [{ requesterId: { in: businessUserIds } }, { addresseeId: { in: businessUserIds } }],
    },
  });
  await prisma.notification.deleteMany({
    where: { userId: { in: [...businessUserIds, ...creators.map((c) => c.userId)] } },
  });

  const job = (input: {
    businessId: string;
    title: string;
    description: string;
    deliverables: Deliverable[];
    status: JobStatus;
    budgetMinPaise: number;
    budgetMaxPaise: number;
    creatorsNeeded?: number;
    categoryName?: string;
    cityId?: string | null;
    applyBy?: Date;
    deliverBy?: Date;
  }) =>
    prisma.job.create({
      data: {
        businessId: input.businessId,
        title: input.title,
        description: input.description,
        deliverables: input.deliverables,
        creatorTypeIds: [],
        categoryIds: input.categoryName
          ? ([categoryId(input.categoryName)].filter(Boolean) as string[])
          : [],
        cityId: input.cityId === undefined ? city(0) : input.cityId,
        budgetMinPaise: input.budgetMinPaise,
        budgetMaxPaise: input.budgetMaxPaise,
        creatorsNeeded: input.creatorsNeeded ?? 1,
        status: input.status,
        applyBy: input.applyBy ?? days(14),
        deliverBy: input.deliverBy ?? days(28),
      },
    });

  const [j1, j2, j3, j4, j5, j6] = await Promise.all([
    job({
      businessId: business1.id,
      title: "Reel for our new menu launch",
      description: "A 30s reel featuring 3 dishes from our new winter menu.",
      deliverables: ["INSTA_REEL"],
      status: "OPEN",
      budgetMinPaise: 150_000,
      budgetMaxPaise: 300_000,
      creatorsNeeded: 2,
      categoryName: "Food & Restaurants",
    }),
    job({
      businessId: business1.id,
      title: "Store visit + Instagram story shoutout",
      description: "Visit the outlet, try the food, and share 3-4 stories tagging us.",
      deliverables: ["STORE_VISIT", "INSTA_STORY"],
      status: "IN_PROGRESS",
      budgetMinPaise: 100_000,
      budgetMaxPaise: 250_000,
      creatorsNeeded: 2,
      categoryName: "Food & Restaurants",
    }),
    job({
      businessId: business1.id,
      title: "UGC video for our delivery app page",
      description: "A short UGC-style video we can reuse as an ad on food delivery apps.",
      deliverables: ["UGC_VIDEO"],
      status: "COMPLETED",
      budgetMinPaise: 200_000,
      budgetMaxPaise: 400_000,
      categoryName: "Food & Restaurants",
    }),
    job({
      businessId: business2.id,
      title: "Bridal makeover reel",
      description: "A before/after bridal makeover reel shot at our studio.",
      deliverables: ["INSTA_REEL", "INSTA_POST"],
      status: "OPEN",
      budgetMinPaise: 300_000,
      budgetMaxPaise: 600_000,
      creatorsNeeded: 2,
      categoryName: "Beauty & Salon",
      cityId: city(1),
    }),
    job({
      businessId: business2.id,
      title: "Spa experience YouTube short",
      description: "A relaxing day-in-the-life short covering our new spa package.",
      deliverables: ["YT_SHORT"],
      status: "OPEN",
      budgetMinPaise: 250_000,
      budgetMaxPaise: 450_000,
      creatorsNeeded: 2,
      categoryName: "Beauty & Salon",
      cityId: city(1),
    }),
    job({
      businessId: business2.id,
      title: "Event appearance at our anniversary event",
      description: "Attend our 5th-anniversary event and post a recap reel.",
      deliverables: ["EVENT_APPEARANCE"],
      status: "CANCELLED",
      budgetMinPaise: 500_000,
      budgetMaxPaise: 800_000,
      categoryName: "Beauty & Salon",
      cityId: city(1),
    }),
  ]);

  const hero = creators[0]!;
  const c = (i: number) => creators[i]!;

  // ---- applications that never became a contract (status variety on the open jobs) ----
  await prisma.jobApplication.createMany({
    data: [
      { jobId: j1.id, creatorId: c(2).id, message: "I'd love to shoot this!", quotePaise: 180_000 },
      { jobId: j1.id, creatorId: c(3).id, message: "Can do it this week.", quotePaise: 200_000 },
      {
        jobId: j1.id,
        creatorId: c(4).id,
        message: "Interested, but might be too busy.",
        quotePaise: 190_000,
        status: "WITHDRAWN",
      },
      {
        jobId: j4.id,
        creatorId: c(7).id,
        message: "I specialise in bridal content.",
        quotePaise: 450_000,
        status: "SHORTLISTED",
      },
      { jobId: j4.id, creatorId: c(8).id, message: "Happy to collaborate.", quotePaise: 400_000 },
      { jobId: j5.id, creatorId: c(9).id, message: "Love the spa concept!", quotePaise: 300_000 },
      {
        jobId: j2.id,
        creatorId: c(5).id,
        message: "Can visit this weekend.",
        quotePaise: 150_000,
        status: "REJECTED",
      },
      {
        jobId: j3.id,
        creatorId: c(6).id,
        message: "I've made UGC ads before.",
        quotePaise: 250_000,
        status: "REJECTED",
      },
    ] satisfies Prisma.JobApplicationCreateManyInput[],
  });
  for (const applicant of [
    { jobId: j1.id, creatorId: c(2).id, businessId: business1.id },
    { jobId: j1.id, creatorId: c(3).id, businessId: business1.id },
    { jobId: j4.id, creatorId: c(7).id, businessId: business2.id },
    { jobId: j4.id, creatorId: c(8).id, businessId: business2.id },
    { jobId: j5.id, creatorId: c(9).id, businessId: business2.id },
  ]) {
    await ensureConversation(prisma, applicant);
  }

  // ---- invites ----
  await prisma.jobInvite.createMany({
    data: [
      { jobId: j1.id, creatorId: c(14).id, message: "We'd love to have you on this one!" },
      {
        jobId: j4.id,
        creatorId: c(15).id,
        message: "You'd be a great fit for our bridal campaign.",
        status: "DECLINED",
      },
    ] satisfies Prisma.JobInviteCreateManyInput[],
  });

  // ---- contracts: one per resting ContractStatus ----
  const contractPlans: {
    job: typeof j1;
    business: typeof business1;
    creator: { id: string; userId: string };
    status: ContractStatus;
    agreedPaise: number;
  }[] = [
    { job: j2, business: business1, creator: hero, status: "ACTIVE", agreedPaise: 220_000 },
    {
      job: j2,
      business: business1,
      creator: c(5),
      status: "AWAITING_PAYMENT",
      agreedPaise: 150_000,
    },
    { job: j3, business: business1, creator: c(1), status: "PAID_OUT", agreedPaise: 280_000 },
    {
      job: j4,
      business: business2,
      creator: c(7),
      status: "PAYMENT_SUBMITTED",
      agreedPaise: 450_000,
    },
    { job: j4, business: business2, creator: c(8), status: "DELIVERED", agreedPaise: 400_000 },
    {
      job: j5,
      business: business2,
      creator: c(9),
      status: "REVISION_REQUESTED",
      agreedPaise: 300_000,
    },
    { job: j5, business: business2, creator: c(11), status: "APPROVED", agreedPaise: 320_000 },
    { job: j1, business: business1, creator: c(12), status: "DISPUTED", agreedPaise: 200_000 },
    { job: j6, business: business2, creator: c(13), status: "CANCELLED", agreedPaise: 600_000 },
  ];

  for (const plan of contractPlans) {
    await seedContract(prisma, { ...plan, adminId });
  }

  // ---- agency jobs: the remaining JobStatus values (DRAFT, CLOSED) + an open remote brief ----
  const [a1, , a3] = await Promise.all([
    job({
      businessId: agency1.id,
      title: "Festive lookbook reels for a D2C label",
      description: "Three styling reels for a client's festive collection. Remote, ship-to-home.",
      deliverables: ["INSTA_REEL", "INSTA_POST"],
      status: "OPEN",
      budgetMinPaise: 250_000,
      budgetMaxPaise: 500_000,
      creatorsNeeded: 3,
      categoryName: "Fashion",
      cityId: null,
    }),
    job({
      businessId: agency1.id,
      title: "Sneaker drop unboxing (draft)",
      description: "Unboxing shorts for a sneaker drop; waiting on client sign-off.",
      deliverables: ["YT_SHORT"],
      status: "DRAFT",
      budgetMinPaise: 150_000,
      budgetMaxPaise: 300_000,
      categoryName: "Fashion",
    }),
    job({
      businessId: agency2.id,
      title: "Gym opening week story takeover",
      description: "Story takeover during a client's gym launch week.",
      deliverables: ["INSTA_STORY"],
      status: "CLOSED",
      budgetMinPaise: 80_000,
      budgetMaxPaise: 150_000,
      categoryName: "Fitness & Gym",
      cityId: city(7),
      applyBy: days(-3),
      deliverBy: days(10),
    }),
  ]);
  await prisma.jobApplication.createMany({
    data: [
      { jobId: a1.id, creatorId: c(10).id, message: "Fashion is my niche!", quotePaise: 300_000 },
      {
        jobId: a1.id,
        creatorId: c(16).id,
        message: "Can turn this around in a week.",
        quotePaise: 280_000,
        status: "SHORTLISTED",
      },
      { jobId: a3.id, creatorId: c(17).id, message: "I train at that gym!", quotePaise: 90_000 },
    ] satisfies Prisma.JobApplicationCreateManyInput[],
  });
  for (const creatorId of [c(10).id, c(16).id]) {
    await ensureConversation(prisma, { jobId: a1.id, creatorId, businessId: agency1.id });
  }
  await prisma.savedJob.createMany({
    data: [
      { creatorId: hero.id, jobId: a1.id },
      { creatorId: hero.id, jobId: j4.id },
    ],
    skipDuplicates: true,
  });

  // ---- direct offers: pending / accepted (→ contract with a rejected payment) / declined ----
  const offer = (input: {
    businessId: string;
    creatorId: string;
    title: string;
    amountPaise: number;
    status: "PENDING" | "ACCEPTED" | "DECLINED";
  }) =>
    prisma.offer.create({
      data: {
        businessId: input.businessId,
        creatorId: input.creatorId,
        title: input.title,
        brief: `${input.title}. Shoot at your own pace; we share the product brief on accept.`,
        deliverables: ["INSTA_REEL"],
        amountPaise: input.amountPaise,
        deliverBy: days(21),
        message: "Loved your recent work, would be great to collaborate!",
        status: input.status,
        expiresAt: days(input.status === "PENDING" ? 6 : 2),
        respondedAt: input.status === "PENDING" ? null : days(-1),
      },
    });
  await offer({
    businessId: business1.id,
    creatorId: hero.id,
    title: "Weekend brunch reel",
    amountPaise: 180_000,
    status: "PENDING",
  });
  await offer({
    businessId: agency2.id,
    creatorId: c(6).id,
    title: "Protein bar taste-test reel",
    amountPaise: 120_000,
    status: "DECLINED",
  });
  const accepted = await offer({
    businessId: agency1.id,
    creatorId: c(10).id,
    title: "Monsoon capsule styling reel",
    amountPaise: 260_000,
    status: "ACCEPTED",
  });
  const offerContract = await prisma.contract.create({
    data: {
      offerId: accepted.id,
      creatorId: c(10).id,
      businessId: agency1.id,
      agreedPaise: accepted.amountPaise,
      deliverBy: accepted.deliverBy,
      status: "AWAITING_PAYMENT",
    },
  });
  const rejectedBreakdown = computePaymentBreakdown(accepted.amountPaise, RATES);
  await prisma.payment.create({
    data: {
      contractId: offerContract.id,
      payerBusinessId: agency1.id,
      amountPaise: rejectedBreakdown.amountPaise,
      gstPaise: rejectedBreakdown.gstPaise,
      platformFeePaise: rejectedBreakdown.platformFeePaise,
      totalPaise: rejectedBreakdown.totalPaise,
      utr: `SEEDREJ${offerContract.id.slice(-8).toUpperCase()}`,
      status: "REJECTED",
      rejectionReason: "UTR not found in our bank statement. Please re-check and resubmit.",
      verifiedById: adminId,
    },
  });
  await prisma.notification.create({
    data: {
      userId: agency1.userId,
      type: NotificationType.PAYMENT_REJECTED,
      title: "Payment could not be verified",
      body: "UTR not found in our bank statement. Please re-check and resubmit.",
      link: `/business/contracts/${offerContract.id}`,
    },
  });
  await prisma.conversation.create({
    data: { creatorId: c(10).id, businessId: agency1.id, contractId: offerContract.id },
  });

  // ---- reviews both ways on the finished contracts ----
  const finished = await prisma.contract.findMany({
    where: { businessId: { in: businessIds }, status: { in: ["APPROVED", "PAID_OUT"] } },
  });
  for (const [i, done] of finished.entries()) {
    await prisma.contractReview.create({
      data: {
        contractId: done.id,
        creatorId: done.creatorId,
        businessId: done.businessId,
        rating: 5 - (i % 2),
        text: "On time, great energy on camera and easy to brief.",
        // Every 5-star review in the dev seed is cleared for the landing page.
        featuredConsent: i % 2 === 0,
      },
    });
    await prisma.businessReview.create({
      data: {
        contractId: done.id,
        creatorId: done.creatorId,
        businessId: done.businessId,
        rating: 4 + (i % 2),
        text: "Clear brief, quick feedback and paid without chasing.",
      },
    });
  }
  await refreshRatings(prisma, {
    creatorIds: finished.map((f) => f.creatorId),
    businessIds: finished.map((f) => f.businessId),
  });

  // ---- shortlists ----
  await prisma.shortlist.create({
    data: {
      businessId: business1.id,
      name: "Winter menu shortlist",
      items: {
        create: [
          { creatorId: c(2).id, note: "Great food close-ups" },
          { creatorId: c(3).id },
          { creatorId: hero.id, note: "Worked with us before" },
        ],
      },
    },
  });
  await prisma.shortlist.create({
    data: {
      businessId: agency1.id,
      name: "Festive roster",
      items: { create: [{ creatorId: c(10).id }, { creatorId: c(16).id }] },
    },
  });

  // ---- connections (user ↔ user): accepted / pending both directions / declined ----
  await prisma.connection.createMany({
    data: [
      {
        requesterId: business1.userId,
        addresseeId: hero.userId,
        status: "ACCEPTED",
        message: "Let's stay in touch for future launches.",
        respondedAt: days(-10),
      },
      {
        requesterId: agency1.userId,
        addresseeId: c(2).userId,
        status: "PENDING",
        message: "We run fashion campaigns, would love to connect.",
      },
      {
        requesterId: c(4).userId,
        addresseeId: business2.userId,
        status: "PENDING",
        message: "Big fan of the studio!",
      },
      {
        requesterId: agency2.userId,
        addresseeId: c(6).userId,
        status: "DECLINED",
        respondedAt: days(-2),
      },
    ],
  });

  const webUrl = process.env.WEB_URL ?? "http://localhost:3000";
  const openJobs = await prisma.job.findMany({
    where: { businessId: { in: businessIds }, status: "OPEN" },
    select: { id: true, title: true },
  });
  const describe = (b: SeededBusiness): string => {
    const tags = [
      b.spec.accountType === "AGENCY" ? "agency" : "business",
      b.spec.verification.toLowerCase(),
      b.spec.incomplete ? "onboarding incomplete" : null,
      b.spec.softDeleted ? "soft-deleted, restorable" : null,
    ].filter(Boolean);
    const page = b.slug && !b.spec.softDeleted ? ` ${webUrl}/b/${b.slug}` : "";
    return `${b.businessName} (${tags.join(", ")})${page}`;
  };

  return [
    {
      role: "ADMIN",
      phone: process.env.SEED_ADMIN_PHONE ?? "+919999999993",
      note: "verify payments, pay out (pnpm --filter @aurevia/api admin:dev)",
    },
    ...businesses.map((b) => ({ role: "BUSINESS", phone: b.spec.phone, note: describe(b) })),
    {
      role: "CREATOR",
      phone: HERO_CREATOR_PHONE,
      note: `${hero.name} — active contract, pending offer, connection, saved jobs`,
    },
    ...openJobs.map((j) => ({
      role: "JOB",
      phone: "(public)",
      note: `${webUrl}/jobs/${jobSlug(j.id, j.title)}`,
    })),
  ];
}

/** Recompute the denormalised rating caches the review service keeps up to date. */
async function refreshRatings(
  prisma: PrismaClient,
  ids: { creatorIds: string[]; businessIds: string[] },
): Promise<void> {
  for (const creatorId of new Set(ids.creatorIds)) {
    const agg = await prisma.contractReview.aggregate({
      where: { creatorId },
      _avg: { rating: true },
      _count: true,
    });
    await prisma.creatorProfile.update({
      where: { id: creatorId },
      data: { ratingAvg: agg._avg.rating ?? 0, ratingCount: agg._count },
    });
  }
  for (const businessId of new Set(ids.businessIds)) {
    const agg = await prisma.businessReview.aggregate({
      where: { businessId },
      _avg: { rating: true },
      _count: true,
    });
    await prisma.businessProfile.update({
      where: { id: businessId },
      data: { ratingAvg: agg._avg.rating ?? 0, ratingCount: agg._count },
    });
  }
}

/**
 * Builds one contract at `status`, replaying every intermediate state it would really have
 * passed through (payment, delivery, revision, payout…) with matching audit-log rows, a
 * conversation with a couple of messages, and the notification each milestone fires — the same
 * side effects the real services produce, just written directly instead of over HTTP.
 */
async function seedContract(
  prisma: PrismaClient,
  input: {
    job: { id: string; title: string; deliverBy: Date };
    business: { id: string; userId: string; businessName: string | null };
    creator: { id: string; userId: string };
    status: ContractStatus;
    agreedPaise: number;
    adminId: string;
  },
): Promise<void> {
  const { job, business, creator, status, agreedPaise, adminId } = input;

  await prisma.jobApplication.upsert({
    where: { jobId_creatorId: { jobId: job.id, creatorId: creator.id } },
    create: {
      jobId: job.id,
      creatorId: creator.id,
      message: "I'd love to work on this.",
      quotePaise: agreedPaise,
      status: "HIRED" satisfies ApplicationStatus,
    },
    update: { status: "HIRED" satisfies ApplicationStatus },
  });

  const contract = await prisma.contract.create({
    data: {
      jobId: job.id,
      creatorId: creator.id,
      businessId: business.id,
      agreedPaise,
      deliverBy: job.deliverBy,
      status: "AWAITING_PAYMENT",
    },
  });
  await ensureConversation(prisma, {
    creatorId: creator.id,
    businessId: business.id,
    jobId: job.id,
    contractId: contract.id,
  });

  const notify = (
    userId: string,
    type: NotificationType,
    title: string,
    body: string,
    link: string,
  ) => prisma.notification.create({ data: { userId, type, title, body, link } });
  const log = (from: ContractStatus, to: ContractStatus) =>
    prisma.auditLog.create({
      data: {
        actorId: adminId,
        action: "contract.status_changed",
        entity: "Contract",
        entityId: contract.id,
        data: { from, to },
      },
    });

  await notify(
    creator.userId,
    NotificationType.HIRED,
    "You've been hired!",
    `You were hired for "${job.title}". Waiting for the business's payment.`,
    "/creator/work",
  );

  if (status === "AWAITING_PAYMENT") return;
  if (status === "CANCELLED") {
    await prisma.contract.update({ where: { id: contract.id }, data: { status: "CANCELLED" } });
    await log("AWAITING_PAYMENT", "CANCELLED");
    return;
  }

  const paymentBreakdown = computePaymentBreakdown(agreedPaise, RATES);
  const payment = await prisma.payment.create({
    data: {
      contractId: contract.id,
      payerBusinessId: business.id,
      amountPaise: paymentBreakdown.amountPaise,
      gstPaise: paymentBreakdown.gstPaise,
      platformFeePaise: paymentBreakdown.platformFeePaise,
      totalPaise: paymentBreakdown.totalPaise,
      utr: `SEEDUTR${contract.id.slice(-8).toUpperCase()}`,
      status: status === "PAYMENT_SUBMITTED" ? "SUBMITTED" : "VERIFIED",
      verifiedById: status === "PAYMENT_SUBMITTED" ? null : adminId,
    },
  });
  await prisma.contract.update({
    where: { id: contract.id },
    data: { status: "PAYMENT_SUBMITTED" },
  });
  await log("AWAITING_PAYMENT", "PAYMENT_SUBMITTED");

  if (status === "PAYMENT_SUBMITTED") return;

  await prisma.contract.update({ where: { id: contract.id }, data: { status: "ACTIVE" } });
  await log("PAYMENT_SUBMITTED", "ACTIVE");
  await prisma.invoice.create({
    data: {
      number: `AUR/SEED/${contract.id.slice(-6).toUpperCase()}`,
      contractId: contract.id,
      businessId: business.id,
      lines: [
        { label: job.title, amountPaise: payment.amountPaise },
        { label: "Platform fee", amountPaise: payment.platformFeePaise },
        { label: "GST", amountPaise: payment.gstPaise },
      ] satisfies Prisma.InputJsonValue,
      totals: { totalPaise: payment.totalPaise } satisfies Prisma.InputJsonValue,
    },
  });
  await notify(
    business.userId,
    NotificationType.PAYMENT_CONFIRMED,
    "Payment confirmed",
    `Your payment for "${job.title}" is verified. The creator can now start work.`,
    `/business/jobs/${job.id}`,
  );
  await prisma.message.create({
    data: {
      conversationId: (
        await prisma.conversation.findFirstOrThrow({
          where: { creatorId: creator.id, businessId: business.id, jobId: job.id },
        })
      ).id,
      senderId: creator.userId,
      body: maskContactDetails(
        "Starting work now, will share the first cut soon! You can also WhatsApp me on 9876543210 if easier.",
      ).masked,
    },
  });

  if (status === "ACTIVE") return;

  const delivery = await prisma.delivery.create({
    data: {
      contractId: contract.id,
      links: [`https://instagram.com/reel/${contract.id.slice(-8)}`],
      note: "First cut, ready for review.",
      status: "SUBMITTED",
    },
  });
  await prisma.contract.update({ where: { id: contract.id }, data: { status: "DELIVERED" } });
  await log("ACTIVE", "DELIVERED");

  if (status === "REVISION_REQUESTED" || status === "DISPUTED") {
    await prisma.delivery.update({
      where: { id: delivery.id },
      data: {
        status: "REVISION_REQUESTED",
        feedback: "Please brighten the colours and trim the intro.",
      },
    });
    await prisma.contract.update({
      where: { id: contract.id },
      data: {
        status: status === "DISPUTED" ? "DISPUTED" : "REVISION_REQUESTED",
        revisionCount: 1,
      },
    });
    await log("DELIVERED", status === "DISPUTED" ? "DISPUTED" : "REVISION_REQUESTED");
    await notify(
      creator.userId,
      NotificationType.REVISION_REQUESTED,
      "A revision was requested",
      "Please brighten the colours and trim the intro.",
      `/creator/work/${contract.id}`,
    );
    return;
  }

  if (status === "DELIVERED") return;

  await prisma.delivery.update({ where: { id: delivery.id }, data: { status: "APPROVED" } });
  await prisma.contract.update({ where: { id: contract.id }, data: { status: "APPROVED" } });
  await log("DELIVERED", "APPROVED");
  await notify(
    creator.userId,
    NotificationType.WORK_APPROVED,
    "Your work was approved!",
    `"${job.title}" — payout is on its way.`,
    "/creator/earnings",
  );

  if (status === "APPROVED") return;

  const payoutBreakdown = computePayoutBreakdown(agreedPaise, RATES);
  const paidAt = new Date();
  await prisma.payout.create({
    data: {
      contractId: contract.id,
      creatorId: creator.id,
      grossPaise: payoutBreakdown.grossPaise,
      commissionPaise: payoutBreakdown.commissionPaise,
      tdsPaise: payoutBreakdown.tdsPaise,
      netPaise: payoutBreakdown.netPaise,
      utr: `SEEDPAYOUT${contract.id.slice(-6).toUpperCase()}`,
      status: "PAID",
      paidById: adminId,
      paidAt,
    },
  });
  await prisma.contract.update({ where: { id: contract.id }, data: { status: "PAYOUT_PENDING" } });
  await log("APPROVED", "PAYOUT_PENDING");
  await prisma.contract.update({ where: { id: contract.id }, data: { status: "PAID_OUT" } });
  await log("PAYOUT_PENDING", "PAID_OUT");
  await notify(
    creator.userId,
    NotificationType.PAYOUT_SENT,
    "You've been paid!",
    `₹${(payoutBreakdown.netPaise / 100).toFixed(2)} for "${job.title}" is on its way.`,
    "/creator/earnings",
  );
}

main().catch((err: unknown) => {
  // eslint-disable-next-line no-console
  console.error(err);
  process.exit(1);
});
