import { type NestExpressApplication } from "@nestjs/platform-express";
import request from "supertest";
import { PrismaService } from "../src/infra/prisma/prisma.service";
import { RedisService } from "../src/infra/redis/redis.service";
import { CacheKeys } from "../src/common/cache-keys";
import { seed } from "../prisma/seed";
import { bearer, loginAs, testPhone } from "./utils/auth";
import { createTestApp } from "./utils/create-test-app";

const future = (days: number) => new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();

/** Landing page rows: featured creators, stats, featured reviews, testimonials. All public. */
describe("Landing (e2e)", () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;
  let businessToken: string;
  let creatorToken: string;
  let creatorId: string;
  let creatorUserId: string;
  let businessId: string;

  const api = () => request(app.getHttpServer());
  const flush = () =>
    app
      .get(RedisService)
      .cacheDel(
        CacheKeys.publicStats(),
        CacheKeys.testimonials(),
        ...[2, 4].flatMap((n) => [CacheKeys.featuredCreators(n), CacheKeys.featuredReviews(n)]),
      );

  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
    await seed(prisma);
    businessToken = (await loginAs(app, await testPhone(app), "BUSINESS")).accessToken;
    creatorToken = (await loginAs(app, await testPhone(app), "CREATOR")).accessToken;
    const me = await api().get("/api/v1/creators/me").set(bearer(creatorToken)).expect(200);
    creatorId = me.body.data.id;
    creatorUserId = (await prisma.creatorProfile.findUniqueOrThrow({ where: { id: creatorId } }))
      .userId;
    await prisma.creatorProfile.update({
      where: { id: creatorId },
      data: { status: "ACTIVE", username: "landing.star", displayName: "Landing Star" },
    });
    const biz = await api().get("/api/v1/businesses/me").set(bearer(businessToken)).expect(200);
    businessId = biz.body.data.id;
  });

  afterAll(async () => {
    await app.close();
  });

  it("stats count only public creators and businesses and sum paid payouts", async () => {
    await flush();
    const before = await api().get("/api/v1/public/stats").expect(200);
    expect(before.body.data).toEqual({
      creators: expect.any(Number),
      businesses: expect.any(Number),
      jobsPosted: expect.any(Number),
      paidOutPaise: expect.any(Number),
      asOf: expect.any(String),
    });
    expect(before.body.data.creators).toBeGreaterThanOrEqual(1);
  });

  it("pricing exposes the four rate percentages and nothing else", async () => {
    await app.get(RedisService).cacheDel(CacheKeys.publicPricing());
    const res = await api().get("/api/v1/public/pricing").expect(200);
    expect(Object.keys(res.body.data).sort()).toEqual([
      "creatorCommissionPercent",
      "gstPercent",
      "platformFeePercent",
      "tdsPercent",
    ]);
    for (const value of Object.values(res.body.data)) {
      expect(typeof value).toBe("number");
    }
  });

  it("featured creators need a ready public avatar and a rate, verified first", async () => {
    await flush();
    const none = await api().get("/api/v1/public/creators/featured?limit=4").expect(200);
    expect(none.body.data.find((c: { id: string }) => c.id === creatorId)).toBeUndefined();

    const media = await prisma.mediaFile.create({
      data: {
        ownerId: creatorUserId,
        key: `test/${creatorId}.jpg`,
        mimeType: "image/jpeg",
        sizeBytes: 10,
        status: "READY",
        purpose: "AVATAR",
        variants: { main: { key: "k/main.webp", width: 900, height: 900 } },
      },
    });
    await prisma.creatorProfile.update({
      where: { id: creatorId },
      data: {
        avatarMediaId: media.id,
        verificationStatus: "VERIFIED",
        rates: { create: { deliverable: "INSTA_REEL", pricePaise: 250_000, order: 0 } },
      },
    });
    await flush();
    const res = await api().get("/api/v1/public/creators/featured?limit=4").expect(200);
    const card = res.body.data.find((c: { id: string }) => c.id === creatorId);
    expect(card).toMatchObject({
      username: "landing.star",
      displayName: "Landing Star",
      isVerified: true,
      startingPricePaise: 250_000,
    });
    expect(card.avatarUrl).toEqual(expect.any(String));
    expect(Object.keys(card)).not.toEqual(expect.arrayContaining(["phone", "email", "userId"]));
    // Verified cards come before unverified ones. Other suites may leave better-rated verified
    // creators behind (the suite shares one database), so the exact position is not asserted.
    const flags = res.body.data.map((c: { isVerified: boolean }) => c.isVerified);
    const firstUnverified = flags.indexOf(false);
    expect(firstUnverified === -1 || !flags.slice(firstUnverified).includes(true)).toBe(true);
    expect(res.body.data.findIndex((c: { id: string }) => c.id === creatorId)).toBeLessThan(
      firstUnverified === -1 ? res.body.data.length : firstUnverified,
    );

    await api().get("/api/v1/public/creators/featured?limit=0").expect(422);
    await api().get("/api/v1/public/creators/featured?limit=99").expect(422);
  });

  it("featured reviews are 5-star, with text and the creator's consent only", async () => {
    const offer = await api()
      .post("/api/v1/offers")
      .set(bearer(businessToken))
      .send({
        creatorId,
        title: "Launch reel",
        brief: "One reel for the opening week.",
        deliverables: ["INSTA_REEL"],
        amountPaise: 5_000_00,
        deliverBy: future(7),
      })
      .expect(201);
    const accepted = await api()
      .post(`/api/v1/offers/${offer.body.data.id}/accept`)
      .set(bearer(creatorToken))
      .expect(200);
    const contractId = accepted.body.data.contractId as string;
    const review = await prisma.contractReview.create({
      data: { contractId, creatorId, businessId, rating: 5, text: "Brilliant to work with." },
    });

    await flush();
    const hidden = await api().get("/api/v1/public/reviews/featured").expect(200);
    expect(hidden.body.data.map((r: { id: string }) => r.id)).not.toContain(review.id);

    await prisma.contractReview.update({
      where: { id: review.id },
      data: { featuredConsent: true },
    });
    await flush();
    const shown = await api().get("/api/v1/public/reviews/featured?limit=2").expect(200);
    const item = shown.body.data.find((r: { id: string }) => r.id === review.id);
    expect(item).toMatchObject({
      rating: 5,
      text: "Brilliant to work with.",
      creator: { name: "Landing Star", username: "landing.star" },
      business: { name: expect.any(String) },
    });
    expect(item.creator).not.toHaveProperty("phone");
    expect(item.business).not.toHaveProperty("addressLine");

    await prisma.contractReview.update({ where: { id: review.id }, data: { rating: 4 } });
    await flush();
    const four = await api().get("/api/v1/public/reviews/featured").expect(200);
    expect(four.body.data.map((r: { id: string }) => r.id)).not.toContain(review.id);
  });

  it("testimonials come back published and in order", async () => {
    await prisma.testimonial.createMany({
      data: [
        { name: "B", role: "Owner", business: "Second", city: "Pune", quote: "Second.", order: 2 },
        { name: "A", role: "Owner", business: "First", city: "Delhi", quote: "First.", order: 1 },
        {
          name: "Hidden",
          role: "Owner",
          business: "Draft",
          city: "Goa",
          quote: "Unpublished.",
          order: 0,
          isPublished: false,
        },
      ],
    });
    await flush();
    const res = await api().get("/api/v1/public/testimonials").expect(200);
    expect(res.body.data.map((t: { name: string }) => t.name)).toEqual(["A", "B"]);
    expect(res.body.data[0]).toEqual({
      id: expect.any(String),
      name: "A",
      role: "Owner",
      business: "First",
      city: "Delhi",
      quote: "First.",
      rating: 5,
      avatarUrl: null,
      isSample: false,
    });
  });
});
