/**
 * LOCAL ONLY: 20 sample creators, 2 businesses, jobs/applications/contracts across every
 * status, chat, payments, payouts and notifications — so the web app (and anyone exercising
 * the creator dashboard by hand) has real-looking data to show.
 *   pnpm db:seed && pnpm db:seed:dev
 * Idempotent (upserts by phone/username; the jobs/contracts section clears and rebuilds its
 * own rows on every run so re-seeding never duplicates them). Refuses to run when
 * NODE_ENV=production.
 * The sample profiles have no avatar, so they are forced ACTIVE here; a real profile needs an
 * avatar to go public.
 */
import {
  computePaymentBreakdown,
  computePayoutBreakdown,
  maskContactDetails,
  NotificationType,
} from "@aurevia/shared";
import {
  type ApplicationStatus,
  type ContractStatus,
  type Deliverable,
  type JobStatus,
  type Platform,
  type Prisma,
  PrismaClient,
} from "@prisma/client";
import { ensureConversation } from "../src/modules/jobs/ensure-conversation";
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
      creators.push({ id: profile.id, userId: user.id, name });
    }

    const adminId = await seedAdmin(prisma, process.env.SEED_ADMIN_PHONE ?? "+919999999993");
    const logins = await seedBusinessesAndJobs(prisma, { creators, cities, categories, adminId });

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

type City = { id: string; name: string };
type Category = { id: string; name: string };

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

  const business1User = await prisma.user.upsert({
    where: { phone: BUSINESS_1_PHONE },
    create: {
      phone: BUSINESS_1_PHONE,
      name: "Spice Route Kitchen",
      roles: ["BUSINESS"],
      activeRole: "BUSINESS",
    },
    update: {},
  });
  const business1 = await prisma.businessProfile.upsert({
    where: { userId: business1User.id },
    create: {
      userId: business1User.id,
      businessName: "Spice Route Kitchen",
      category: "Restaurant",
      cityId: city(0),
    },
    update: { businessName: "Spice Route Kitchen", category: "Restaurant", cityId: city(0) },
  });

  const business2User = await prisma.user.upsert({
    where: { phone: BUSINESS_2_PHONE },
    create: {
      phone: BUSINESS_2_PHONE,
      name: "Glow Beauty Studio",
      roles: ["BUSINESS"],
      activeRole: "BUSINESS",
    },
    update: {},
  });
  const business2 = await prisma.businessProfile.upsert({
    where: { userId: business2User.id },
    create: {
      userId: business2User.id,
      businessName: "Glow Beauty Studio",
      category: "Salon",
      cityId: city(1),
    },
    update: { businessName: "Glow Beauty Studio", category: "Salon", cityId: city(1) },
  });

  // Rebuild from scratch: Conversation->Job is onDelete:SetNull (not cascade), so it has to be
  // cleared explicitly or old rows would pile up, null-jobId, on every re-seed.
  await prisma.conversation.deleteMany({
    where: { businessId: { in: [business1.id, business2.id] } },
  });
  await prisma.job.deleteMany({ where: { businessId: { in: [business1.id, business2.id] } } });
  await prisma.notification.deleteMany({
    where: {
      userId: { in: [business1User.id, business2User.id, ...creators.map((c) => c.userId)] },
    },
  });

  const now = Date.now();
  const days = (n: number) => new Date(now + n * 86_400_000);
  const categoryId = (name: string) => categories.find((c) => c.name === name)?.id;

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
        cityId: input.cityId ?? city(0),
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

  return [
    {
      role: "ADMIN",
      phone: process.env.SEED_ADMIN_PHONE ?? "+919999999993",
      note: "verify payments, pay out",
    },
    {
      role: "BUSINESS",
      phone: BUSINESS_1_PHONE,
      note: `${business1.businessName} — owns jobs/contracts on the restaurant side`,
    },
    {
      role: "BUSINESS",
      phone: BUSINESS_2_PHONE,
      note: `${business2.businessName} — owns jobs/contracts on the salon side`,
    },
    {
      role: "CREATOR",
      phone: HERO_CREATOR_PHONE,
      note: `${hero.name} — has an active contract, chat and earnings history`,
    },
  ];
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
