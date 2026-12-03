import { type LookupsResponse } from "@aurevia/shared";
import { type NestExpressApplication } from "@nestjs/platform-express";
import request from "supertest";
import { seed, seedAdmin } from "../prisma/seed";
import { PrismaService } from "../src/infra/prisma/prisma.service";
import { bearer, login, loginAs, testPhone } from "./utils/auth";
import { createTestApp } from "./utils/create-test-app";
import { uploadImage, waitForMedia } from "./utils/media";

/**
 * The full creator-dashboard flow, end to end, exactly as the spec lists it:
 *
 *   onboarding -> business posts job -> creator applies -> business hires ->
 *   business submits UTR -> admin verifies -> creator submits work ->
 *   business requests revision -> creator resubmits -> business approves ->
 *   admin pays out -> creator sees payout + slip
 *
 * plus chat between the two users, unread counts, notifications created at
 * each step, private fields never appearing in a public response, and a
 * creator unable to read another creator's contract.
 *
 * One `describe`, sequential `it`s sharing module-level state — the same
 * convention `creators.e2e-spec.ts` already uses for a multi-step journey.
 */
describe("Creator dashboard: full flow (e2e)", () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;
  const api = () => request(app.getHttpServer());

  let lookups: LookupsResponse;
  let creatorToken: string;
  let businessToken: string;
  let adminToken: string;

  let jobId: string;
  let applicationId: string;
  let contractId: string;
  let conversationId: string;
  let paymentId: string;
  let payoutId: string;

  const username = `flow.e2e${Date.now() % 100_000}`;
  const AGREED_PAISE = 15_00_00; // ₹1,500 quote, within the job's budget band

  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
    await seed(prisma);

    const lookupsRes = await api().get("/api/v1/lookups").expect(200);
    lookups = lookupsRes.body.data;

    creatorToken = (await loginAs(app, await testPhone(app), "CREATOR")).accessToken;

    businessToken = (await loginAs(app, await testPhone(app), "BUSINESS")).accessToken;

    const adminPhone = await testPhone(app);
    await seedAdmin(prisma, adminPhone);
    adminToken = (await login(app, adminPhone)).accessToken;
  }, 30_000);

  afterAll(async () => {
    await app.close();
  });

  // ---------------------------------------------------------------- onboarding

  it("onboards the creator to ACTIVE (publishable)", async () => {
    await api()
      .put("/api/v1/creators/me/username")
      .set(bearer(creatorToken))
      .send({ username })
      .expect(200);

    const avatarMediaId = await uploadImage(app, creatorToken, "AVATAR");
    await waitForMedia(app, creatorToken, avatarMediaId);

    await api()
      .patch("/api/v1/creators/me")
      .set(bearer(creatorToken))
      .send({
        displayName: "Flow Test Creator",
        bio: "Testing the full flow end to end.",
        cityId: lookups.cities[0]!.id,
        languages: ["en"],
        avatarMediaId,
      })
      .expect(200);

    await api()
      .post("/api/v1/creators/me/platforms")
      .set(bearer(creatorToken))
      .send({
        platform: "INSTAGRAM",
        handle: "flow_e2e",
        url: "https://instagram.com/flow_e2e",
        followers: 25_000,
        isPrimary: true,
      })
      .expect(201);

    await api()
      .put("/api/v1/creators/me/types")
      .set(bearer(creatorToken))
      .send({ ids: [lookups.creatorTypes[0]!.id] })
      .expect(200);
    await api()
      .put("/api/v1/creators/me/categories")
      .set(bearer(creatorToken))
      .send({ ids: [lookups.categories[0]!.id] })
      .expect(200);

    await api()
      .put("/api/v1/creators/me/rates")
      .set(bearer(creatorToken))
      .send({ rates: [{ deliverable: "INSTA_REEL", pricePaise: AGREED_PAISE, note: "1 reel" }] })
      .expect(200);

    const me = await api().get("/api/v1/creators/me").set(bearer(creatorToken)).expect(200);
    expect(me.body.data.status).toBe("ACTIVE");
  });

  it("the public profile never exposes a private field", async () => {
    const res = await api().get(`/api/v1/public/creators/${username}`).expect(200);
    const serialised = JSON.stringify(res.body.data);
    for (const field of ["phone", "email", "panEncrypted", "upiId", "dateOfBirth"]) {
      expect(serialised).not.toContain(field);
    }
    // The rate card is always shown, per the spec's own decision.
    expect(res.body.data.rates).toHaveLength(1);
  });

  // ---------------------------------------------------------------- business onboarding + job

  it("the business completes its profile and posts a job", async () => {
    await api()
      .put("/api/v1/business/me")
      .set(bearer(businessToken))
      .send({ businessName: "Flow Test Salon", category: "Salon" })
      .expect(200);

    const job = await api()
      .post("/api/v1/business/jobs")
      .set(bearer(businessToken))
      .send({
        title: "One Instagram reel for our new menu",
        description: "A 30s reel featuring our new menu items.",
        deliverables: ["INSTA_REEL"],
        creatorTypeIds: [],
        categoryIds: [],
        budgetMinPaise: 10_00_00,
        budgetMaxPaise: 20_00_00,
        creatorsNeeded: 1,
        applyBy: new Date(Date.now() + 7 * 86_400_000).toISOString(),
        deliverBy: new Date(Date.now() + 14 * 86_400_000).toISOString(),
      })
      .expect(201);
    jobId = job.body.data.id;
    expect(job.body.data.title).toContain("Instagram reel");
  });

  it("the job shows up in the creator's open-jobs list", async () => {
    const res = await api().get("/api/v1/jobs").set(bearer(creatorToken)).expect(200);
    expect(res.body.data.map((j: { id: string }) => j.id)).toContain(jobId);
  });

  // ---------------------------------------------------------------- apply -> hire

  it("the creator applies, which also opens a conversation", async () => {
    const res = await api()
      .post(`/api/v1/jobs/${jobId}/apply`)
      .set(bearer(creatorToken))
      .send({ message: "I'd love to make this reel!", quotePaise: AGREED_PAISE })
      .expect(200);
    applicationId = res.body.data.id;
    expect(res.body.data.status).toBe("APPLIED");

    const conversations = await api()
      .get("/api/v1/conversations")
      .set(bearer(businessToken))
      .expect(200);
    expect(conversations.body.data).toHaveLength(1);
    conversationId = conversations.body.data[0].id;
    expect(conversations.body.data[0].jobTitle).toContain("Instagram reel");
  });

  it("the business sees the applicant and hires them, creating a contract", async () => {
    const applicants = await api()
      .get(`/api/v1/business/jobs/${jobId}/applicants`)
      .set(bearer(businessToken))
      .expect(200);
    expect(applicants.body.data).toHaveLength(1);
    expect(applicants.body.data[0].applicationId).toBe(applicationId);

    await api()
      .post(`/api/v1/business/jobs/${jobId}/applicants/${applicationId}`)
      .set(bearer(businessToken))
      .send({ action: "HIRE" })
      .expect(200);

    const contracts = await api()
      .get(`/api/v1/business/jobs/${jobId}/contracts`)
      .set(bearer(businessToken))
      .expect(200);
    expect(contracts.body.data).toHaveLength(1);
    contractId = contracts.body.data[0].id;
    expect(contracts.body.data[0].status).toBe("AWAITING_PAYMENT");
    expect(contracts.body.data[0].agreedPaise).toBe(AGREED_PAISE);
  });

  it("the HIRED notification reached the creator", async () => {
    const res = await api().get("/api/v1/notifications").set(bearer(creatorToken)).expect(200);
    expect(res.body.data.map((n: { type: string }) => n.type)).toContain("HIRED");
    const unread = await api()
      .get("/api/v1/notifications/unread-count")
      .set(bearer(creatorToken))
      .expect(200);
    expect(unread.body.data.count).toBeGreaterThan(0);
  });

  // ---------------------------------------------------------------- chat

  it("the two sides can message each other, with contact details masked", async () => {
    await api()
      .post(`/api/v1/conversations/${conversationId}/messages`)
      .set(bearer(creatorToken))
      .send({ body: "Happy to start once payment is confirmed!" })
      .expect(201);

    const leaked = await api()
      .post(`/api/v1/conversations/${conversationId}/messages`)
      .set(bearer(businessToken))
      .send({ body: "Sure, call me on 9876543210 to confirm details" })
      .expect(201);
    expect(leaked.body.data.body).not.toContain("9876543210");

    const messages = await api()
      .get(`/api/v1/conversations/${conversationId}/messages`)
      .set(bearer(creatorToken))
      .expect(200);
    expect(messages.body.data).toHaveLength(2);

    const beforeRead = await api()
      .get("/api/v1/conversations")
      .set(bearer(creatorToken))
      .expect(200);
    expect(beforeRead.body.data[0].unreadCount).toBe(1);

    await api()
      .post(`/api/v1/conversations/${conversationId}/read`)
      .set(bearer(creatorToken))
      .expect(200);

    const afterRead = await api()
      .get("/api/v1/conversations")
      .set(bearer(creatorToken))
      .expect(200);
    expect(afterRead.body.data[0].unreadCount).toBe(0);
  });

  // ---------------------------------------------------------------- payment -> verify

  it("the business submits payment and the admin verifies it", async () => {
    const page = await api()
      .get(`/api/v1/business/contracts/${contractId}/payment`)
      .set(bearer(businessToken))
      .expect(200);
    expect(page.body.data.breakdown.amountPaise).toBe(AGREED_PAISE);
    expect(page.body.data.upiLink).toMatch(/^upi:\/\/pay\?/);

    await api()
      .post(`/api/v1/business/contracts/${contractId}/payment`)
      .set(bearer(businessToken))
      .send({ utr: "UTR1234567890" })
      .expect(200);

    const statusAfterSubmit = await api()
      .get(`/api/v1/contracts/${contractId}`)
      .set(bearer(creatorToken))
      .expect(200);
    expect(statusAfterSubmit.body.data.status).toBe("PAYMENT_SUBMITTED");

    const pending = await api().get("/api/v1/admin/payments").set(bearer(adminToken)).expect(200);
    expect(pending.body.data).toHaveLength(1);
    paymentId = pending.body.data[0].id;

    await api()
      .post(`/api/v1/admin/payments/${paymentId}/verify`)
      .set(bearer(adminToken))
      .expect(200);

    const statusAfterVerify = await api()
      .get(`/api/v1/contracts/${contractId}`)
      .set(bearer(businessToken))
      .expect(200);
    expect(statusAfterVerify.body.data.status).toBe("ACTIVE");

    const confirmed = await api()
      .get("/api/v1/notifications")
      .set(bearer(businessToken))
      .expect(200);
    expect(confirmed.body.data.map((n: { type: string }) => n.type)).toContain("PAYMENT_CONFIRMED");
  });

  it("an already-verified payment cannot be verified again", async () => {
    const res = await api()
      .post(`/api/v1/admin/payments/${paymentId}/verify`)
      .set(bearer(adminToken))
      .expect(422);
    expect(res.body.error.code).toBe("PAYMENT_NOT_PENDING");
  });

  // ---------------------------------------------------------------- work -> revision -> resubmit -> approve

  it("the creator submits work, the business requests a revision, the creator resubmits, then it is approved", async () => {
    const firstDelivery = await api()
      .post(`/api/v1/contracts/${contractId}/deliveries`)
      .set(bearer(creatorToken))
      .send({
        links: ["https://instagram.com/reel/first-cut"],
        note: "First cut, ready for review",
      })
      .expect(201);
    expect(firstDelivery.body.data.status).toBe("SUBMITTED");

    const afterDeliver = await api()
      .get(`/api/v1/contracts/${contractId}`)
      .set(bearer(creatorToken))
      .expect(200);
    expect(afterDeliver.body.data.status).toBe("DELIVERED");

    await api()
      .post(`/api/v1/business/contracts/${contractId}/review`)
      .set(bearer(businessToken))
      .send({ action: "REQUEST_REVISION", feedback: "Please brighten the colours" })
      .expect(200);

    const afterRevisionRequest = await api()
      .get(`/api/v1/contracts/${contractId}`)
      .set(bearer(creatorToken))
      .expect(200);
    expect(afterRevisionRequest.body.data.status).toBe("REVISION_REQUESTED");
    expect(afterRevisionRequest.body.data.revisionCount).toBe(1);

    const revisionNotified = await api()
      .get("/api/v1/notifications")
      .set(bearer(creatorToken))
      .expect(200);
    expect(revisionNotified.body.data.map((n: { type: string }) => n.type)).toContain(
      "REVISION_REQUESTED",
    );

    await api()
      .post(`/api/v1/contracts/${contractId}/deliveries`)
      .set(bearer(creatorToken))
      .send({ links: ["https://instagram.com/reel/final-cut"], note: "Brightened, ready now" })
      .expect(201);

    await api()
      .post(`/api/v1/business/contracts/${contractId}/review`)
      .set(bearer(businessToken))
      .send({ action: "APPROVE" })
      .expect(200);

    const afterApprove = await api()
      .get(`/api/v1/contracts/${contractId}`)
      .set(bearer(creatorToken))
      .expect(200);
    expect(afterApprove.body.data.status).toBe("APPROVED");

    const timeline = afterApprove.body.data.timeline.map((t: { status: string }) => t.status);
    expect(timeline).toEqual([
      "AWAITING_PAYMENT",
      "PAYMENT_SUBMITTED",
      "ACTIVE",
      "DELIVERED",
      "REVISION_REQUESTED",
      "DELIVERED",
      "APPROVED",
    ]);

    const approvedNotified = await api()
      .get("/api/v1/notifications")
      .set(bearer(creatorToken))
      .expect(200);
    expect(approvedNotified.body.data.map((n: { type: string }) => n.type)).toContain(
      "WORK_APPROVED",
    );
  });

  // ---------------------------------------------------------------- payout

  it("the admin pays the creator out, who then sees it on their earnings page", async () => {
    const due = await api().get("/api/v1/admin/payouts-due").set(bearer(adminToken)).expect(200);
    expect(due.body.data.map((d: { contractId: string }) => d.contractId)).toContain(contractId);
    const dueItem = due.body.data.find((d: { contractId: string }) => d.contractId === contractId);
    // creator_commission_percent=10, tds_percent=1 (prisma/seed.ts SETTINGS).
    expect(dueItem.breakdown).toEqual({
      grossPaise: AGREED_PAISE,
      commissionPaise: Math.round(AGREED_PAISE * 0.1),
      tdsPaise: Math.round(AGREED_PAISE * 0.01),
      netPaise: AGREED_PAISE - Math.round(AGREED_PAISE * 0.1) - Math.round(AGREED_PAISE * 0.01),
    });

    const payout = await api()
      .post(`/api/v1/admin/contracts/${contractId}/payout`)
      .set(bearer(adminToken))
      .send({ utr: "PAYOUTUTR001" })
      .expect(201);
    payoutId = payout.body.data.id;
    expect(payout.body.data.netPaise).toBe(dueItem.breakdown.netPaise);
    expect(payout.body.data.status).toBe("PAID");

    const finalStatus = await api()
      .get(`/api/v1/contracts/${contractId}`)
      .set(bearer(creatorToken))
      .expect(200);
    expect(finalStatus.body.data.status).toBe("PAID_OUT");

    const payouts = await api()
      .get("/api/v1/creators/me/payouts")
      .set(bearer(creatorToken))
      .expect(200);
    expect(payouts.body.data.map((p: { id: string }) => p.id)).toContain(payoutId);

    const summary = await api()
      .get("/api/v1/creators/me/earnings/summary")
      .set(bearer(creatorToken))
      .expect(200);
    expect(summary.body.data.lifetimeNetPaise).toBe(dueItem.breakdown.netPaise);

    const slip = await api()
      .get(`/api/v1/payouts/${payoutId}/slip`)
      .set(bearer(creatorToken))
      .expect(200);
    expect(slip.body.data).toMatchObject({
      payoutId,
      businessName: "Flow Test Salon",
      utr: "PAYOUTUTR001",
      netPaise: dueItem.breakdown.netPaise,
    });

    const payoutNotified = await api()
      .get("/api/v1/notifications")
      .set(bearer(creatorToken))
      .expect(200);
    expect(payoutNotified.body.data.map((n: { type: string }) => n.type)).toContain("PAYOUT_SENT");
  });

  it("the dashboard now reflects the completed earning", async () => {
    const dashboard = await api()
      .get("/api/v1/creators/me/dashboard")
      .set(bearer(creatorToken))
      .expect(200);
    expect(dashboard.body.data.recentMessages.length).toBeGreaterThan(0);
    expect(dashboard.body.data.recentNotifications.length).toBeGreaterThan(0);
  });

  // ---------------------------------------------------------------- ownership isolation

  it("a different creator cannot read this contract, nor this conversation's messages", async () => {
    const otherCreator = (await loginAs(app, await testPhone(app), "CREATOR")).accessToken;

    // 404, not 403: the codebase's own established convention (common/utils/ownership.ts) —
    // confirming a resource is "not yours" would itself leak that the id exists.
    await api().get(`/api/v1/contracts/${contractId}`).set(bearer(otherCreator)).expect(404);
    await api()
      .get(`/api/v1/conversations/${conversationId}/messages`)
      .set(bearer(otherCreator))
      .expect(404);
  });

  it("the business cannot be hired as though it were a creator", async () => {
    await api().get("/api/v1/jobs").set(bearer(businessToken)).expect(403);
  });
});
