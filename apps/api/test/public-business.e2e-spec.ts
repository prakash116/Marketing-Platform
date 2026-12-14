import { type NestExpressApplication } from "@nestjs/platform-express";
import request from "supertest";
import { PrismaService } from "../src/infra/prisma/prisma.service";
import { seed } from "../prisma/seed";
import { bearer, loginAs, testPhone } from "./utils/auth";
import { createTestApp } from "./utils/create-test-app";
import { PublicBusinessService } from "../src/modules/business/public-business.service";

const future = (days: number) => new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();

/** T13: public business profile — allow-list serializer, cache busting, viewer state. */
describe("Public business profile (e2e)", () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;
  let businessToken: string;
  let creatorToken: string;
  let creatorId: string;
  let businessId: string;
  const slug = "tasty-bites";

  const api = () => request(app.getHttpServer());

  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
    await seed(prisma);
    businessToken = (await loginAs(app, await testPhone(app), "BUSINESS")).accessToken;
    creatorToken = (await loginAs(app, await testPhone(app), "CREATOR")).accessToken;
    const me = await api().get("/api/v1/creators/me").set(bearer(creatorToken)).expect(200);
    creatorId = me.body.data.id;
    await prisma.creatorProfile.update({
      where: { id: creatorId },
      data: { status: "ACTIVE", username: "publicfan", displayName: "Public Fan" },
    });
    const biz = await api().get("/api/v1/businesses/me").set(bearer(businessToken)).expect(200);
    businessId = biz.body.data.id;
    await prisma.businessProfile.update({
      where: { id: businessId },
      data: {
        slug,
        status: "ACTIVE",
        businessName: "Tasty Bites",
        tagline: "Fresh food, honest prices",
        about: "A neighbourhood kitchen.",
        addressLine: "12 Secret Lane", // private — must never appear publicly
        gstin: "29ABCDE1234F1Z5", // private
        legalName: "Tasty Bites Pvt Ltd", // private
        invoiceEmail: "bills@tastybites.example", // private
      },
    });
    // One open job + one approved contract + one creator review.
    await api()
      .post("/api/v1/business/jobs")
      .set(bearer(businessToken))
      .send({
        title: "Food reels",
        description: "Weekly reels from our kitchen for three months.",
        deliverables: ["INSTA_REEL"],
        budgetMinPaise: 2_000_00,
        budgetMaxPaise: 4_000_00,
        creatorsNeeded: 1,
        applyBy: future(10),
        deliverBy: future(40),
      })
      .expect(201);
    const offer = await api()
      .post("/api/v1/offers")
      .set(bearer(businessToken))
      .send({
        creatorId,
        title: "Launch coverage",
        brief: "Cover our new outlet launch.",
        deliverables: ["INSTA_POST"],
        amountPaise: 2_500_00,
        deliverBy: future(14),
      })
      .expect(201);
    const accepted = await api()
      .post(`/api/v1/offers/${offer.body.data.id}/accept`)
      .set(bearer(creatorToken))
      .expect(200);
    const contractId = accepted.body.data.contractId as string;
    await prisma.contract.update({ where: { id: contractId }, data: { status: "APPROVED" } });
    await api()
      .post(`/api/v1/contracts/${contractId}/review-business`)
      .set(bearer(creatorToken))
      .send({ rating: 5, text: "Great client." })
      .expect(200);
  });

  afterAll(async () => {
    await app.close();
  });

  it("serves the public profile without any private field", async () => {
    const res = await api().get(`/api/v1/public/businesses/${slug}`).expect(200);
    const d = res.body.data;
    expect(d.businessName).toBe("Tasty Bites");
    expect(d.accountTypeLabel).toBeDefined();
    expect(d.stats.jobsPosted).toBeGreaterThanOrEqual(1);
    expect(d.stats.creatorsHired).toBe(1);
    expect(d.stats.rating).toEqual({ average: 5, count: 1 });
    expect(d.openJobs.length).toBeGreaterThanOrEqual(1);
    expect(d.collaborations[0].creator.username).toBe("publicfan");
    expect(d.reviews[0].rating).toBe(5);
    expect(d.viewer).toEqual({
      isSelf: false,
      role: "anonymous",
      connectionStatus: "none",
      canMessage: false,
    });

    const raw = JSON.stringify(d);
    expect(raw).not.toContain("Secret Lane");
    expect(raw).not.toContain("29ABCDE1234F1Z5");
    expect(raw).not.toContain("Pvt Ltd");
    expect(raw).not.toContain("bills@tastybites.example");
    expect(raw).not.toContain("billing");
  });

  it("counts views for strangers but not the owner, and marks the owner isSelf", async () => {
    const before = (await prisma.businessProfile.findUniqueOrThrow({ where: { id: businessId } }))
      .profileViews;
    const own = await api()
      .get(`/api/v1/public/businesses/${slug}`)
      .set(bearer(businessToken))
      .expect(200);
    expect(own.body.data.viewer.isSelf).toBe(true);
    await api().get(`/api/v1/public/businesses/${slug}`).expect(200);
    // The increment is fire-and-forget; give it a beat.
    await new Promise((r) => setTimeout(r, 200));
    const after = (await prisma.businessProfile.findUniqueOrThrow({ where: { id: businessId } }))
      .profileViews;
    expect(after).toBe(before + 1);
  });

  it("busts the cache when the profile changes", async () => {
    await api().get(`/api/v1/public/businesses/${slug}`).expect(200); // warm
    await api()
      .patch("/api/v1/businesses/me")
      .set(bearer(businessToken))
      .send({ tagline: "New tagline after cache bust" })
      .expect(200);
    const res = await api().get(`/api/v1/public/businesses/${slug}`).expect(200);
    expect(res.body.data.tagline).toBe("New tagline after cache bust");
  });

  it("hides the sections the owner switches off, but never the rating or reviews", async () => {
    const me = await api().get("/api/v1/businesses/me").set(bearer(businessToken)).expect(200);
    expect(me.body.data.visibility).toEqual({
      openJobs: true,
      collaborations: true,
      connections: true,
      stats: true,
    });

    // Partial updates merge: only the keys sent change.
    const patched = await api()
      .patch("/api/v1/businesses/me")
      .set(bearer(businessToken))
      .send({ visibility: { openJobs: false, collaborations: false } })
      .expect(200);
    expect(patched.body.data.visibility).toEqual({
      openJobs: false,
      collaborations: false,
      connections: true,
      stats: true,
    });
    await api()
      .patch("/api/v1/businesses/me")
      .set(bearer(businessToken))
      .send({ visibility: { connections: false, stats: false } })
      .expect(200);

    const d = (await api().get(`/api/v1/public/businesses/${slug}`).expect(200)).body.data;
    expect(d.sections).toEqual({
      openJobs: false,
      collaborations: false,
      connections: false,
      stats: false,
    });
    expect(d.openJobs).toEqual([]);
    expect(d.collaborations).toEqual([]);
    expect(d.connections).toBe(0);
    expect(d.connectionsPreview).toEqual([]);
    expect(d.stats.jobsPosted).toBe(0);
    expect(d.stats.creatorsHired).toBe(0);
    expect(d.stats.rating).toEqual({ average: 5, count: 1 });
    expect(d.reviews).toHaveLength(1);
    expect(d.reviews[0].creator.username).toBe("publicfan");

    await api()
      .patch("/api/v1/businesses/me")
      .set(bearer(businessToken))
      .send({ visibility: { notAKey: true } })
      .expect(200);
    await api()
      .patch("/api/v1/businesses/me")
      .set(bearer(businessToken))
      .send({ visibility: { openJobs: "yes" } })
      .expect(422);

    const restored = await api()
      .patch("/api/v1/businesses/me")
      .set(bearer(businessToken))
      .send({
        visibility: { openJobs: true, collaborations: true, connections: true, stats: true },
      })
      .expect(200);
    expect(Object.values(restored.body.data.visibility).every(Boolean)).toBe(true);
    const again = (await api().get(`/api/v1/public/businesses/${slug}`).expect(200)).body.data;
    expect(again.openJobs.length).toBeGreaterThanOrEqual(1);
  });

  it("404s for unknown, draft or deleted businesses", async () => {
    await api().get("/api/v1/public/businesses/nope").expect(404);

    await prisma.businessProfile.update({ where: { id: businessId }, data: { status: "DRAFT" } });
    await app.get(PublicBusinessService).bust(slug);
    await api().get(`/api/v1/public/businesses/${slug}`).expect(404);

    await prisma.businessProfile.update({
      where: { id: businessId },
      data: { status: "ACTIVE", deletedAt: new Date() },
    });
    await api().get(`/api/v1/public/businesses/${slug}`).expect(404);
  });
});
