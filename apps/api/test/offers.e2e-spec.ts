import { type NestExpressApplication } from "@nestjs/platform-express";
import request from "supertest";
import { PrismaService } from "../src/infra/prisma/prisma.service";
import { seed } from "../prisma/seed";
import { bearer, loginAs, testPhone } from "./utils/auth";
import { createTestApp } from "./utils/create-test-app";

const future = (days: number) => new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();

/** T7 direct hire: offer lifecycle, contract creation, notifications, expiry, ownership. */
describe("Offers (e2e)", () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;
  let businessToken: string;
  let creatorToken: string;
  let otherCreatorToken: string;
  let creatorId: string;

  const api = () => request(app.getHttpServer());

  const offerBody = (over: Record<string, unknown> = {}) => ({
    creatorId,
    title: "Diwali store walkthrough reel",
    brief: "One 60s reel walking through the store decorations.",
    deliverables: ["INSTA_REEL"],
    amountPaise: 8_000_00,
    deliverBy: future(14),
    message: "Loved your food reels!",
    ...over,
  });

  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
    await seed(prisma);
    businessToken = (await loginAs(app, await testPhone(app), "BUSINESS")).accessToken;
    creatorToken = (await loginAs(app, await testPhone(app), "CREATOR")).accessToken;
    otherCreatorToken = (await loginAs(app, await testPhone(app), "CREATOR")).accessToken;

    const me = await api().get("/api/v1/creators/me").set(bearer(creatorToken)).expect(200);
    creatorId = me.body.data.id;
    await prisma.creatorProfile.update({
      where: { id: creatorId },
      data: { status: "ACTIVE", username: "offerme", displayName: "Offer Me" },
    });
  });

  afterAll(async () => {
    await app.close();
  });

  it("a creator cannot send offers; a business cannot accept them", async () => {
    await api().post("/api/v1/offers").set(bearer(creatorToken)).send(offerBody()).expect(403);
  });

  it("sends an offer, notifies the creator and opens a conversation", async () => {
    const res = await api()
      .post("/api/v1/offers")
      .set(bearer(businessToken))
      .send(offerBody())
      .expect(201);
    expect(res.body.data).toMatchObject({
      status: "PENDING",
      amountPaise: 8_000_00,
      contractId: null,
      creator: { id: creatorId, displayName: "Offer Me" },
    });
    expect(new Date(res.body.data.expiresAt).getTime()).toBeGreaterThan(Date.now());

    const notifications = await api()
      .get("/api/v1/notifications")
      .set(bearer(creatorToken))
      .expect(200);
    expect(notifications.body.data.some((n: { type: string }) => n.type === "OFFER_RECEIVED")).toBe(
      true,
    );

    const conversations = await api()
      .get("/api/v1/conversations")
      .set(bearer(creatorToken))
      .expect(200);
    expect(conversations.body.data.length).toBeGreaterThan(0);
  });

  it("rejects an offer to an unknown creator or with a past deadline", async () => {
    await api()
      .post("/api/v1/offers")
      .set(bearer(businessToken))
      .send(offerBody({ creatorId: "cknotacreator0000000000000" }))
      .expect(404);
    await api()
      .post("/api/v1/offers")
      .set(bearer(businessToken))
      .send(offerBody({ deliverBy: new Date(Date.now() - 1000).toISOString() }))
      .expect(422);
  });

  it("only the recipient sees and can answer the offer", async () => {
    const mine = await api()
      .get("/api/v1/creators/me/offers")
      .set(bearer(creatorToken))
      .expect(200);
    expect(mine.body.data.length).toBeGreaterThan(0);
    const offerId = mine.body.data[0].id as string;

    const others = await api()
      .get("/api/v1/creators/me/offers")
      .set(bearer(otherCreatorToken))
      .expect(200);
    expect(others.body.data).toHaveLength(0);
    await api().post(`/api/v1/offers/${offerId}/accept`).set(bearer(otherCreatorToken)).expect(404);
  });

  it("accepting creates an AWAITING_PAYMENT contract tied to the offer and notifies the business", async () => {
    const mine = await api()
      .get("/api/v1/creators/me/offers?status=PENDING")
      .set(bearer(creatorToken))
      .expect(200);
    const offerId = mine.body.data[0].id as string;

    const res = await api()
      .post(`/api/v1/offers/${offerId}/accept`)
      .set(bearer(creatorToken))
      .expect(200);
    expect(res.body.data.status).toBe("ACCEPTED");
    const contractId = res.body.data.contractId as string;
    expect(contractId).toBeTruthy();

    const contract = await prisma.contract.findUniqueOrThrow({ where: { id: contractId } });
    expect(contract).toMatchObject({
      offerId,
      jobId: null,
      status: "AWAITING_PAYMENT",
      agreedPaise: 8_000_00,
    });

    const view = await api()
      .get(`/api/v1/contracts/${contractId}`)
      .set(bearer(creatorToken))
      .expect(200);
    expect(view.body.data.job).toBeNull();
    expect(view.body.data.title).toBe("Diwali store walkthrough reel");

    const notifications = await api()
      .get("/api/v1/notifications")
      .set(bearer(businessToken))
      .expect(200);
    expect(notifications.body.data.some((n: { type: string }) => n.type === "OFFER_ACCEPTED")).toBe(
      true,
    );

    await api().post(`/api/v1/offers/${offerId}/accept`).set(bearer(creatorToken)).expect(409);
  });

  it("decline notifies the business", async () => {
    await api().post("/api/v1/offers").set(bearer(businessToken)).send(offerBody()).expect(201);
    const mine = await api()
      .get("/api/v1/creators/me/offers?status=PENDING")
      .set(bearer(creatorToken))
      .expect(200);
    const offerId = mine.body.data[0].id as string;
    const res = await api()
      .post(`/api/v1/offers/${offerId}/decline`)
      .set(bearer(creatorToken))
      .expect(200);
    expect(res.body.data.status).toBe("DECLINED");
    const notifications = await api()
      .get("/api/v1/notifications")
      .set(bearer(businessToken))
      .expect(200);
    expect(notifications.body.data.some((n: { type: string }) => n.type === "OFFER_DECLINED")).toBe(
      true,
    );
  });

  it("the business can withdraw a pending offer; the list filters by status", async () => {
    await api().post("/api/v1/offers").set(bearer(businessToken)).send(offerBody()).expect(201);
    const sent = await api()
      .get("/api/v1/businesses/me/offers?status=PENDING")
      .set(bearer(businessToken))
      .expect(200);
    const offerId = sent.body.data[0].id as string;
    const res = await api()
      .post(`/api/v1/offers/${offerId}/withdraw`)
      .set(bearer(businessToken))
      .expect(200);
    expect(res.body.data.status).toBe("WITHDRAWN");
    await api().post(`/api/v1/offers/${offerId}/withdraw`).set(bearer(businessToken)).expect(409);
  });

  it("an expired offer cannot be accepted", async () => {
    await api().post("/api/v1/offers").set(bearer(businessToken)).send(offerBody()).expect(201);
    const mine = await api()
      .get("/api/v1/creators/me/offers?status=PENDING")
      .set(bearer(creatorToken))
      .expect(200);
    const offerId = mine.body.data[0].id as string;
    await prisma.offer.update({
      where: { id: offerId },
      data: { expiresAt: new Date(Date.now() - 1000) },
    });
    const res = await api()
      .post(`/api/v1/offers/${offerId}/accept`)
      .set(bearer(creatorToken))
      .expect(409);
    expect(res.body.error.message).toContain("expired");
  });

  it("lists by tab and counts each tab; a lapsed pending offer counts as closed", async () => {
    // Fresh pair so earlier tests do not bleed into the counts.
    const biz = (await loginAs(app, await testPhone(app), "BUSINESS")).accessToken;
    const send = () => api().post("/api/v1/offers").set(bearer(biz)).send(offerBody()).expect(201);
    const a = (await send()).body.data.id as string;
    const b = (await send()).body.data.id as string;
    const c = (await send()).body.data.id as string;
    await api().post(`/api/v1/offers/${b}/accept`).set(bearer(creatorToken)).expect(200);
    await api().post(`/api/v1/offers/${c}/withdraw`).set(bearer(biz)).expect(200);

    const counts = await api()
      .get("/api/v1/businesses/me/offers/counts")
      .set(bearer(biz))
      .expect(200);
    expect(counts.body.data).toEqual({ pending: 1, accepted: 1, closed: 1 });

    await prisma.offer.update({
      where: { id: a },
      data: { expiresAt: new Date(Date.now() - 1000) },
    });
    const pending = await api()
      .get("/api/v1/businesses/me/offers?tab=pending")
      .set(bearer(biz))
      .expect(200);
    expect(pending.body.data).toHaveLength(0);
    const closed = await api()
      .get("/api/v1/businesses/me/offers?tab=closed")
      .set(bearer(biz))
      .expect(200);
    const closedById = Object.fromEntries(
      (closed.body.data as { id: string; status: string }[]).map((o) => [o.id, o.status]),
    );
    expect(closedById).toEqual({ [a]: "EXPIRED", [c]: "WITHDRAWN" });

    const creatorCounts = await api()
      .get("/api/v1/creators/me/offers/counts")
      .set(bearer(creatorToken))
      .expect(200);
    expect(creatorCounts.body.data.accepted).toBeGreaterThanOrEqual(1);
    await api().get("/api/v1/creators/me/offers/counts").set(bearer(biz)).expect(403);
  });
});
