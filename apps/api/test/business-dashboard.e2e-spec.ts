import { type NestExpressApplication } from "@nestjs/platform-express";
import request from "supertest";
import { PrismaService } from "../src/infra/prisma/prisma.service";
import { seed } from "../prisma/seed";
import { bearer, loginAs, testPhone } from "./utils/auth";
import { createTestApp } from "./utils/create-test-app";

const future = (days: number) => new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();

/** T11: business dashboard — stats, spend series, pending actions, cache busting. */
describe("Business dashboard (e2e)", () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;
  let businessToken: string;
  let creatorToken: string;
  let creatorId: string;

  const api = () => request(app.getHttpServer());
  const dashboard = () =>
    api().get("/api/v1/businesses/me/dashboard").set(bearer(businessToken)).expect(200);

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
      data: { status: "ACTIVE", username: "dashme", displayName: "Dash Me" },
    });
  });

  afterAll(async () => {
    await app.close();
  });

  it("returns empty-state stats and a 12-month spend series", async () => {
    const res = await dashboard();
    const d = res.body.data;
    expect(d.stats).toMatchObject({
      openJobs: 0,
      activeContracts: 0,
      creatorsHired: 0,
      spendThisMonthPaise: 0,
      lifetimeSpendPaise: 0,
      pendingPayments: 0,
      applicationsToReview: 0,
    });
    expect(d.spendByMonth).toHaveLength(12);
    expect(d.pendingActions).toEqual([]);
    expect(d.trends).toEqual({
      jobsPosted: { current: 0, previous: 0 },
      applicationsReceived: { current: 0, previous: 0 },
      contractsStarted: { current: 0, previous: 0 },
      spendPaise: { current: 0, previous: 0 },
    });
    expect(typeof d.stats.unreadMessages).toBe("number");
  });

  it("creating an offer busts the cache and surfaces a pending action", async () => {
    await dashboard(); // warm the cache
    await api()
      .post("/api/v1/offers")
      .set(bearer(businessToken))
      .send({
        creatorId,
        title: "Dashboard offer",
        brief: "One reel to test the dashboard.",
        deliverables: ["INSTA_REEL"],
        amountPaise: 2_000_00,
        deliverBy: future(7),
      })
      .expect(201);

    const res = await dashboard();
    const kinds = res.body.data.pendingActions.map((a: { kind: string }) => a.kind);
    expect(kinds).toContain("OFFER_AWAITING_REPLY");
  });

  it("an accepted offer shows an active contract and a payment-to-submit action", async () => {
    const offers = await api()
      .get("/api/v1/businesses/me/offers")
      .set(bearer(businessToken))
      .expect(200);
    const offerId = offers.body.data[0].id;
    await api().post(`/api/v1/offers/${offerId}/accept`).set(bearer(creatorToken)).expect(200);

    const res = await dashboard();
    const d = res.body.data;
    expect(d.stats.activeContracts).toBe(1);
    expect(d.stats.creatorsHired).toBe(1);
    expect(d.stats.pendingPayments).toBe(1);
    const kinds = d.pendingActions.map((a: { kind: string }) => a.kind);
    expect(kinds).toContain("PAYMENT_TO_SUBMIT");
    expect(kinds).not.toContain("OFFER_AWAITING_REPLY");
  });

  it("posting a job busts the cache so openJobs updates at once", async () => {
    await dashboard(); // warm the cache
    await api()
      .post("/api/v1/business/jobs")
      .set(bearer(businessToken))
      .send({
        title: "Dashboard job",
        description: "A job created to check the dashboard counters update.",
        deliverables: ["INSTA_POST"],
        budgetMinPaise: 1_000_00,
        budgetMaxPaise: 2_000_00,
        creatorsNeeded: 1,
        applyBy: future(5),
        deliverBy: future(15),
      })
      .expect(201);

    const res = await dashboard();
    expect(res.body.data.stats.openJobs).toBe(1);
    // The accepted offer above started a contract; this job counts as posted in the last 30 days.
    expect(res.body.data.trends.jobsPosted).toEqual({ current: 1, previous: 0 });
    expect(res.body.data.trends.contractsStarted).toEqual({ current: 1, previous: 0 });
  });

  it("is business-only", async () => {
    await api().get("/api/v1/businesses/me/dashboard").set(bearer(creatorToken)).expect(403);
  });
});
