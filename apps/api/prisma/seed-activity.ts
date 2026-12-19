/* eslint-disable no-console */
/**
 * LOCAL ONLY: gives the 10 influencers from `pnpm db:import:creators` (phones
 * +918100000001…10) a realistic history so their /creator dashboard is fully populated from
 * the database: 6 business clients, contracts in every resting status spread over the last 6
 * months (payments, deliveries, payouts), open jobs matching each creator, invites,
 * applications, chats with unread messages, notifications and profile views.
 *
 *   pnpm db:import:creators && pnpm db:seed:activity
 *
 * Idempotent: everything it owns hangs off the 6 businesses (+918200000001…06), the creators'
 * notifications, and profile views with a `seedact-` viewer hash, and is cleared first.
 * Refuses to run when NODE_ENV=production.
 */
import { computePaymentBreakdown, computePayoutBreakdown, NotificationType } from "@aurevia/shared";
import {
  type ApplicationStatus,
  type ContractStatus,
  type Deliverable,
  PrismaClient,
} from "@prisma/client";
import { createScriptClient } from "./client";
import { seedAdmin, SETTINGS } from "./seed";

try {
  process.loadEnvFile(".env");
} catch {
  // Env may come from the shell instead.
}

const RATES = {
  gstPercent: SETTINGS.gst_percent as number,
  platformFeePercent: SETTINGS.business_commission_percent as number,
  creatorCommissionPercent: SETTINGS.creator_commission_percent as number,
  tdsPercent: SETTINGS.tds_percent as number,
};

const CREATOR_PHONES = Array.from(
  { length: 10 },
  (_, i) => `+9181000000${String(i + 1).padStart(2, "0")}`,
);

const BUSINESSES = [
  { phone: "+918200000001", name: "Chai Point Café", category: "Restaurant", city: "Mumbai" },
  { phone: "+918200000002", name: "Urban Threads", category: "Fashion", city: "Delhi" },
  { phone: "+918200000003", name: "FitFuel Nutrition", category: "Fitness", city: "Bengaluru" },
  { phone: "+918200000004", name: "Wanderlust Holidays", category: "Travel", city: "Jaipur" },
  { phone: "+918200000005", name: "GadgetKart", category: "Electronics", city: "Hyderabad" },
  { phone: "+918200000006", name: "Glamour Box Cosmetics", category: "Beauty", city: "Pune" },
];

const CAMPAIGNS: { title: string; description: string; deliverables: Deliverable[] }[] = [
  {
    title: "Festive launch reel",
    description: "A 30s reel introducing our festive collection.",
    deliverables: ["INSTA_REEL"],
  },
  {
    title: "Store visit + stories",
    description: "Visit our outlet and share 3–4 stories tagging us.",
    deliverables: ["STORE_VISIT", "INSTA_STORY"],
  },
  {
    title: "UGC ad video",
    description: "A UGC-style video we can run as a performance ad.",
    deliverables: ["UGC_VIDEO"],
  },
  {
    title: "YouTube Short review",
    description: "An honest 45s review of our bestseller.",
    deliverables: ["YT_SHORT"],
  },
  {
    title: "Carousel post + reel combo",
    description: "One carousel post and one reel for the new range.",
    deliverables: ["INSTA_POST", "INSTA_REEL"],
  },
  {
    title: "Weekend pop-up appearance",
    description: "Attend our weekend pop-up and post a recap reel.",
    deliverables: ["EVENT_APPEARANCE", "INSTA_REEL"],
  },
];

const DAY = 86_400_000;
const now = Date.now();
const ago = (days: number) => new Date(now - days * DAY);
const ahead = (days: number) => new Date(now + days * DAY);

type Business = { id: string; userId: string; businessName: string };
type Creator = {
  id: string;
  userId: string;
  name: string;
  cityId: string | null;
  typeIds: string[];
  categoryIds: string[];
  basePaise: number;
};

/** One contract's resting state and timeline (days ago it started / was paid). */
type Plan = {
  status: ContractStatus;
  startedDaysAgo: number;
  paidDaysAgo?: number;
  deliverInDays: number;
  multiplier: number;
};

function plansFor(i: number): Plan[] {
  const plans: Plan[] = [
    {
      status: "PAID_OUT",
      startedDaysAgo: 170,
      paidDaysAgo: 150,
      deliverInDays: -158,
      multiplier: 1,
    },
    {
      status: "PAID_OUT",
      startedDaysAgo: 135,
      paidDaysAgo: 118,
      deliverInDays: -124,
      multiplier: 1.4,
    },
    {
      status: "PAID_OUT",
      startedDaysAgo: 100,
      paidDaysAgo: 86,
      deliverInDays: -90,
      multiplier: 0.8,
    },
    {
      status: "PAID_OUT",
      startedDaysAgo: 70,
      paidDaysAgo: 52,
      deliverInDays: -58,
      multiplier: 1.2,
    },
    {
      status: "PAID_OUT",
      startedDaysAgo: 40,
      paidDaysAgo: 24,
      deliverInDays: -28,
      multiplier: 1.6,
    },
    // Paid this month (a couple of hours ago is always inside the current month).
    {
      status: "PAID_OUT",
      startedDaysAgo: 18,
      paidDaysAgo: 0.1,
      deliverInDays: -3,
      multiplier: 1.1,
    },
    { status: "APPROVED", startedDaysAgo: 14, deliverInDays: -1, multiplier: 1.3 },
    { status: "ACTIVE", startedDaysAgo: 6, deliverInDays: 1.25, multiplier: 0.9 },
  ];
  if (i % 2 === 0) {
    plans.push({ status: "ACTIVE", startedDaysAgo: 3, deliverInDays: 10, multiplier: 1.5 });
  }
  if (i % 3 === 0) {
    plans.push({
      status: "REVISION_REQUESTED",
      startedDaysAgo: 12,
      deliverInDays: 3,
      multiplier: 1,
    });
  } else if (i % 3 === 1) {
    plans.push({ status: "DELIVERED", startedDaysAgo: 9, deliverInDays: 2, multiplier: 1.2 });
  }
  return plans;
}

async function main(): Promise<void> {
  if (process.env.NODE_ENV === "production") {
    throw new Error("seed-activity refuses to run in production");
  }
  const prisma = createScriptClient();
  try {
    const adminId = await seedAdmin(prisma, process.env.SEED_ADMIN_PHONE ?? "+919999999993");
    const cities = await prisma.city.findMany();
    const cityId = (name: string) => cities.find((c) => c.name === name)?.id ?? null;

    // ---- creators (must already exist from `db:import:creators`) ----
    const users = await prisma.user.findMany({
      where: { phone: { in: CREATOR_PHONES } },
      include: {
        creatorProfile: {
          include: {
            types: true,
            categories: true,
            rates: { orderBy: { pricePaise: "asc" }, take: 1 },
          },
        },
      },
    });
    const creators: Creator[] = CREATOR_PHONES.flatMap((phone) => {
      const user = users.find((u) => u.phone === phone);
      const profile = user?.creatorProfile;
      if (!user || !profile) return [];
      return [
        {
          id: profile.id,
          userId: user.id,
          name: profile.displayName ?? user.name ?? phone,
          cityId: profile.cityId,
          typeIds: profile.types.map((t) => t.creatorTypeId),
          categoryIds: profile.categories.map((c) => c.categoryId),
          basePaise: profile.rates[0]?.pricePaise ?? 300_000,
        },
      ];
    });
    if (!creators.length) {
      throw new Error("No imported creators found — run `pnpm db:import:creators` first.");
    }

    // ---- businesses ----
    const businesses: Business[] = [];
    for (const b of BUSINESSES) {
      const user = await prisma.user.upsert({
        where: { phone: b.phone },
        create: { phone: b.phone, name: b.name, roles: ["BUSINESS"], activeRole: "BUSINESS" },
        update: { name: b.name },
      });
      const profile = await prisma.businessProfile.upsert({
        where: { userId: user.id },
        create: {
          userId: user.id,
          businessName: b.name,
          category: b.category,
          cityId: cityId(b.city),
        },
        update: { businessName: b.name, category: b.category, cityId: cityId(b.city) },
      });
      businesses.push({ id: profile.id, userId: user.id, businessName: b.name });
    }
    const businessIds = businesses.map((b) => b.id);

    // ---- clear what a previous run created ----
    // Conversation->Job is SetNull (not cascade), so conversations go first, explicitly.
    await prisma.conversation.deleteMany({ where: { businessId: { in: businessIds } } });
    await prisma.job.deleteMany({ where: { businessId: { in: businessIds } } });
    await prisma.notification.deleteMany({
      where: {
        userId: { in: [...creators.map((c) => c.userId), ...businesses.map((b) => b.userId)] },
      },
    });
    await prisma.profileView.deleteMany({ where: { viewerHash: { startsWith: "seedact-" } } });

    const summary: string[] = [];
    for (const [i, creator] of creators.entries()) {
      const clients = Array.from(
        { length: 3 + (i % 2) },
        (_, k) => businesses[(i + k) % businesses.length]!,
      );
      const counts = await seedCreator(prisma, { i, creator, clients, adminId });
      summary.push(`${creator.name.padEnd(16)} ${counts}`);
    }

    console.log(`Activity seeded for ${creators.length} creator(s):`);
    for (const line of summary) console.log(`  ${line}`);
    console.log(`\nBusiness logins (OTP ${process.env.OTP_STATIC_CODE ?? "123456"}):`);
    for (const b of BUSINESSES) console.log(`  ${b.phone}  ${b.name} (${b.city})`);
  } finally {
    await prisma.$disconnect();
  }
}

async function seedCreator(
  prisma: PrismaClient,
  input: { i: number; creator: Creator; clients: Business[]; adminId: string },
): Promise<string> {
  const { i, creator, clients, adminId } = input;
  const plans = plansFor(i);
  const conversations: { id: string; business: Business; title: string; status: string }[] = [];

  // ---- contracts ----
  for (const [k, plan] of plans.entries()) {
    const business = clients[k % clients.length]!;
    const campaign = CAMPAIGNS[(i + k) % CAMPAIGNS.length]!;
    const agreedPaise = Math.round((creator.basePaise * plan.multiplier) / 100) * 100;
    const startedAt = ago(plan.startedDaysAgo);
    const deliverBy = ahead(plan.deliverInDays);
    const done = plan.status === "PAID_OUT";

    const job = await prisma.job.create({
      data: {
        businessId: business.id,
        title: `${campaign.title} — ${business.businessName}`,
        description: campaign.description,
        deliverables: campaign.deliverables,
        creatorTypeIds: creator.typeIds,
        categoryIds: creator.categoryIds,
        cityId: creator.cityId,
        budgetMinPaise: Math.round(agreedPaise * 0.8),
        budgetMaxPaise: Math.round(agreedPaise * 1.2),
        creatorsNeeded: 1,
        status: done ? "COMPLETED" : "IN_PROGRESS",
        applyBy: new Date(startedAt.getTime() - 2 * DAY),
        deliverBy,
        createdAt: new Date(startedAt.getTime() - 5 * DAY),
      },
    });
    await prisma.jobApplication.create({
      data: {
        jobId: job.id,
        creatorId: creator.id,
        message: "Would love to create this for you!",
        quotePaise: agreedPaise,
        status: "HIRED" satisfies ApplicationStatus,
        createdAt: new Date(startedAt.getTime() - 3 * DAY),
      },
    });
    const contract = await prisma.contract.create({
      data: {
        jobId: job.id,
        creatorId: creator.id,
        businessId: business.id,
        agreedPaise,
        deliverBy,
        status: plan.status,
        revisionCount: plan.status === "REVISION_REQUESTED" ? 1 : 0,
        createdAt: startedAt,
      },
    });

    const pay = computePaymentBreakdown(agreedPaise, RATES);
    await prisma.payment.create({
      data: {
        contractId: contract.id,
        payerBusinessId: business.id,
        amountPaise: pay.amountPaise,
        gstPaise: pay.gstPaise,
        platformFeePaise: pay.platformFeePaise,
        totalPaise: pay.totalPaise,
        utr: `SEEDACT${contract.id.slice(-8).toUpperCase()}`,
        status: "VERIFIED",
        verifiedById: adminId,
        createdAt: new Date(startedAt.getTime() + DAY / 2),
      },
    });

    if (plan.status !== "ACTIVE") {
      await prisma.delivery.create({
        data: {
          contractId: contract.id,
          links: [`https://instagram.com/reel/${contract.id.slice(-10)}`],
          note: "Final cut is ready — let me know your thoughts!",
          status:
            plan.status === "DELIVERED"
              ? "SUBMITTED"
              : plan.status === "REVISION_REQUESTED"
                ? "REVISION_REQUESTED"
                : "APPROVED",
          feedback:
            plan.status === "REVISION_REQUESTED"
              ? "Love it! Could you add our logo in the last frame and trim the intro?"
              : null,
        },
      });
    }

    if (done && plan.paidDaysAgo !== undefined) {
      const out = computePayoutBreakdown(agreedPaise, RATES);
      const paidAt = ago(plan.paidDaysAgo);
      await prisma.payout.create({
        data: {
          contractId: contract.id,
          creatorId: creator.id,
          grossPaise: out.grossPaise,
          commissionPaise: out.commissionPaise,
          tdsPaise: out.tdsPaise,
          netPaise: out.netPaise,
          utr: `SEEDACTPO${contract.id.slice(-6).toUpperCase()}`,
          status: "PAID",
          paidById: adminId,
          paidAt,
          createdAt: paidAt,
        },
      });
    }

    // Chats only for the live contracts (the ones a creator is actually talking about).
    if (!done && conversations.length < 3) {
      const conversation = await prisma.conversation.create({
        data: {
          creatorId: creator.id,
          businessId: business.id,
          jobId: job.id,
          contractId: contract.id,
          createdAt: startedAt,
        },
      });
      conversations.push({
        id: conversation.id,
        business,
        title: job.title,
        status: plan.status,
      });
    }
  }

  // ---- messages ----
  let unread = 0;
  for (const [k, convo] of conversations.entries()) {
    const thread: { from: "creator" | "business"; body: string }[] = [
      { from: "business", body: `Hi ${creator.name.split(" ")[0]}! Excited to work with you.` },
      { from: "creator", body: "Thank you! I've gone through the brief, sounds super fun." },
      {
        from: "business",
        body: "Great. Please keep the product in frame for the first 3 seconds.",
      },
      { from: "creator", body: "Noted 👍 I'll share a draft soon." },
    ];
    if (convo.status === "REVISION_REQUESTED") {
      thread.push({ from: "business", body: "Small change: please add our logo at the end." });
    } else if (convo.status === "ACTIVE") {
      thread.push({ from: "business", body: "Any update on the draft? Our launch is close 🙂" });
    } else {
      thread.push({ from: "business", body: "Received it, reviewing with the team today." });
    }
    if (k === 0) thread.push({ from: "business", body: "Also, can we do a story on launch day?" });

    const start = now - (k + 1) * 6 * 3_600_000 - thread.length * 1_800_000;
    for (const [m, msg] of thread.entries()) {
      const createdAt = new Date(start + m * 1_800_000);
      const isLast = m >= thread.length - (k === 0 ? 2 : 1);
      const fromBusiness = msg.from === "business";
      const isUnread = fromBusiness && isLast;
      if (isUnread) unread += 1;
      await prisma.message.create({
        data: {
          conversationId: convo.id,
          senderId: fromBusiness ? convo.business.userId : creator.userId,
          body: msg.body,
          createdAt,
          readAt: isUnread ? null : new Date(createdAt.getTime() + 600_000),
        },
      });
    }
    await prisma.conversation.update({
      where: { id: convo.id },
      data: { lastMessageAt: new Date(start + (thread.length - 1) * 1_800_000) },
    });
  }

  // ---- open jobs matching this creator + invites + applications ----
  const openJobs = [];
  for (let k = 0; k < 5; k += 1) {
    const business = clients[(k + 1) % clients.length]!;
    const campaign = CAMPAIGNS[(i + k + 3) % CAMPAIGNS.length]!;
    const budget = Math.round((creator.basePaise * (1 + k * 0.25)) / 100) * 100;
    openJobs.push(
      await prisma.job.create({
        data: {
          businessId: business.id,
          title: `${campaign.title} for ${business.businessName}`,
          description: campaign.description,
          deliverables: campaign.deliverables,
          creatorTypeIds: creator.typeIds,
          categoryIds: creator.categoryIds,
          cityId: creator.cityId,
          budgetMinPaise: budget,
          budgetMaxPaise: Math.round(budget * 1.6),
          creatorsNeeded: 1 + (k % 2),
          status: k === 4 ? "IN_PROGRESS" : "OPEN",
          applyBy: ahead(8 + k * 3),
          deliverBy: ahead(20 + k * 3),
          createdAt: ago(k + 1),
        },
      }),
    );
  }
  const inviteCount = 1 + (i % 2);
  for (let k = 0; k < inviteCount; k += 1) {
    await prisma.jobInvite.create({
      data: {
        jobId: openJobs[k]!.id,
        creatorId: creator.id,
        message: "Loved your recent content — would you be up for this?",
        createdAt: ago(k + 0.5),
      },
    });
  }
  const applications: ApplicationStatus[] = ["APPLIED", "SHORTLISTED", "REJECTED"];
  for (const [k, status] of applications.entries()) {
    const job = openJobs[2 + k]!;
    await prisma.jobApplication.create({
      data: {
        jobId: job.id,
        creatorId: creator.id,
        message: "Hi! This fits my audience perfectly. Happy to share past results.",
        quotePaise: job.budgetMinPaise,
        status,
        createdAt: ago(k + 1),
      },
    });
  }

  // ---- notifications ----
  const notes: {
    type: NotificationType;
    title: string;
    body: string;
    link: string;
    hoursAgo: number;
    read: boolean;
  }[] = [
    {
      type: NotificationType.INVITE_RECEIVED,
      title: "New job invite",
      body: `${openJobs[0]!.title} — you've been invited to apply.`,
      link: "/creator/jobs/invites",
      hoursAgo: 3,
      read: false,
    },
    {
      type: NotificationType.PAYOUT_SENT,
      title: "You've been paid!",
      body: "Your latest payout is on its way to your account.",
      link: "/creator/earnings",
      hoursAgo: 5,
      read: false,
    },
    {
      type: NotificationType.APPLICATION_SHORTLISTED,
      title: "You've been shortlisted",
      body: `${openJobs[3]!.title} — the business shortlisted you.`,
      link: "/creator/jobs/applications",
      hoursAgo: 20,
      read: false,
    },
    {
      type: i % 3 === 0 ? NotificationType.REVISION_REQUESTED : NotificationType.WORK_APPROVED,
      title: i % 3 === 0 ? "A revision was requested" : "Your work was approved!",
      body:
        i % 3 === 0
          ? "Please add the logo in the last frame and trim the intro."
          : "Payout is on its way.",
      link: "/creator/work",
      hoursAgo: 30,
      read: i % 3 !== 0,
    },
    {
      type: NotificationType.PAYMENT_CONFIRMED,
      title: "Payment confirmed",
      body: "The business's payment is verified — you can start work.",
      link: "/creator/work",
      hoursAgo: 6 * 24,
      read: true,
    },
    {
      type: NotificationType.HIRED,
      title: "You've been hired!",
      body: "A new contract has started.",
      link: "/creator/work",
      hoursAgo: 6.5 * 24,
      read: true,
    },
  ];
  for (const n of notes) {
    const createdAt = new Date(now - n.hoursAgo * 3_600_000);
    await prisma.notification.create({
      data: {
        userId: creator.userId,
        type: n.type,
        title: n.title,
        body: n.body,
        link: n.link,
        createdAt,
        readAt: n.read ? new Date(createdAt.getTime() + 3_600_000) : null,
      },
    });
  }

  // ---- profile views: previous 30 days < last 30 days, so the trend is positive ----
  const previous = 12 + i * 2;
  const recent = 22 + i * 5;
  const views = [
    ...Array.from({ length: previous }, (_, n) => ({ n, daysAgo: 31 + ((n * 7) % 29) })),
    ...Array.from({ length: recent }, (_, n) => ({ n: n + 1000, daysAgo: (n * 11) % 30 })),
  ].map(({ n, daysAgo }) => {
    const day = ago(daysAgo);
    day.setUTCHours(0, 0, 0, 0);
    return { creatorId: creator.id, viewerHash: `seedact-${i}-${n}`, day };
  });
  await prisma.profileView.createMany({ data: views, skipDuplicates: true });

  return (
    `${clients.length} clients, ${plans.length} contracts, 5 open jobs, ${inviteCount} invites, ` +
    `3 applications, ${conversations.length} chats (${unread} unread), ${notes.length} notifications, ` +
    `${recent}/${previous} views (30d/prev)`
  );
}

main().catch((err: unknown) => {
  console.error(err);
  process.exit(1);
});
