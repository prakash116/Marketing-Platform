import { type NestExpressApplication } from "@nestjs/platform-express";
import request from "supertest";
import { PrismaService } from "../src/infra/prisma/prisma.service";
import { seed } from "../prisma/seed";
import { bearer, loginAs, testPhone } from "./utils/auth";
import { createTestApp } from "./utils/create-test-app";

const future = (days: number) => new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();

/** T26: message permission, chat counterpart + unread filter, connections by kind, my reviews. */
describe("Business messages, connections and reviews (e2e)", () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;
  let businessToken: string;
  let creatorToken: string;
  let creatorId: string;
  let businessId: string;
  let contractId: string;
  let conversationId: string;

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
      data: { status: "ACTIVE", username: "socialtest", displayName: "Social Test" },
    });
    const biz = await api().get("/api/v1/businesses/me").set(bearer(businessToken)).expect(200);
    businessId = biz.body.data.id;
    await prisma.businessProfile.update({
      where: { id: businessId },
      data: { slug: "social-test-biz", businessName: "Social Test Biz", status: "ACTIVE" },
    });
  });

  afterAll(async () => {
    await app.close();
  });

  it("reports no permission (and no Message) before any relation exists", async () => {
    const perm = await api()
      .get(`/api/v1/conversations/permission?creatorId=${creatorId}`)
      .set(bearer(businessToken))
      .expect(200);
    expect(perm.body.data).toEqual({ creatorId, canMessage: false, conversationId: null });

    const list = await api()
      .post("/api/v1/businesses/me/shortlists")
      .set(bearer(businessToken))
      .send({ name: "Social" })
      .expect(201);
    await api()
      .post(`/api/v1/businesses/me/shortlists/${list.body.data.id}/items`)
      .set(bearer(businessToken))
      .send({ creatorId })
      .expect(201);
    const detail = await api()
      .get(`/api/v1/businesses/me/shortlists/${list.body.data.id}`)
      .set(bearer(businessToken))
      .expect(200);
    expect(detail.body.data.items[0].creator.canMessage).toBe(false);

    const profile = await api()
      .get("/api/v1/public/creators/socialtest")
      .set(bearer(businessToken))
      .expect(200);
    expect(profile.body.data.viewer.canMessage).toBe(false);

    // The lightweight viewer endpoints the server-rendered pages hydrate from agree.
    const creatorViewer = await api()
      .get("/api/v1/public/creators/socialtest/viewer")
      .set(bearer(businessToken))
      .expect(200);
    expect(creatorViewer.body.data).toEqual({
      isSelf: false,
      role: "business",
      connectionStatus: "none",
      canMessage: false,
    });
    const businessViewer = await api()
      .get("/api/v1/public/businesses/social-test-biz/viewer")
      .set(bearer(creatorToken))
      .expect(200);
    expect(businessViewer.body.data).toEqual({
      isSelf: false,
      role: "creator",
      connectionStatus: "none",
      canMessage: false,
    });
    const anonymous = await api()
      .get("/api/v1/public/businesses/social-test-biz/viewer")
      .expect(200);
    expect(anonymous.body.data.role).toBe("anonymous");
    const own = await api()
      .get("/api/v1/public/businesses/social-test-biz/viewer")
      .set(bearer(businessToken))
      .expect(200);
    expect(own.body.data.isSelf).toBe(true);
    await api().get("/api/v1/public/businesses/no-such-biz/viewer").expect(404);
    await api().get("/api/v1/public/creators/nosuchcreator/viewer").expect(404);
  });

  it("an offer unlocks messaging; the chat names each side with kind, profile id and handle", async () => {
    const offer = await api()
      .post("/api/v1/offers")
      .set(bearer(businessToken))
      .send({
        creatorId,
        title: "Social reel",
        brief: "One reel about our new menu.",
        deliverables: ["INSTA_REEL"],
        amountPaise: 5_000_00,
        deliverBy: future(14),
      })
      .expect(201);

    const perm = await api()
      .get(`/api/v1/conversations/permission?creatorId=${creatorId}`)
      .set(bearer(businessToken))
      .expect(200);
    expect(perm.body.data.canMessage).toBe(true);
    const profile = await api()
      .get("/api/v1/public/creators/socialtest")
      .set(bearer(businessToken))
      .expect(200);
    expect(profile.body.data.viewer.canMessage).toBe(true);
    // Both viewer endpoints now allow messaging, in each direction.
    const creatorViewer = await api()
      .get("/api/v1/public/creators/socialtest/viewer")
      .set(bearer(businessToken))
      .expect(200);
    expect(creatorViewer.body.data.canMessage).toBe(true);
    const businessViewer = await api()
      .get("/api/v1/public/businesses/social-test-biz/viewer")
      .set(bearer(creatorToken))
      .expect(200);
    expect(businessViewer.body.data.canMessage).toBe(true);
    const page = await api().get("/api/v1/public/businesses/social-test-biz").expect(200);
    expect(page.body.data.id).toBe(businessId);
    expect(page.body.data).not.toHaveProperty("userId");

    const started = await api()
      .post("/api/v1/conversations")
      .set(bearer(businessToken))
      .send({ creatorId, context: { offerId: offer.body.data.id } })
      .expect(200);
    conversationId = started.body.data.id;
    expect(started.body.data.counterpart).toMatchObject({
      kind: "creator",
      profileId: creatorId,
      handle: "socialtest",
    });

    const creatorSide = await api()
      .get("/api/v1/conversations")
      .set(bearer(creatorToken))
      .expect(200);
    const item = creatorSide.body.data.find((c: { id: string }) => c.id === conversationId);
    expect(item.counterpart).toMatchObject({
      kind: "business",
      profileId: businessId,
      handle: "social-test-biz",
    });

    const accepted = await api()
      .post(`/api/v1/offers/${offer.body.data.id}/accept`)
      .set(bearer(creatorToken))
      .expect(200);
    contractId = accepted.body.data.contractId;
  });

  it("filters unread conversations and links message notifications to the right side", async () => {
    await api()
      .post(`/api/v1/conversations/${conversationId}/messages`)
      .set(bearer(creatorToken))
      .send({ body: "Hi! Happy to work on this." })
      .expect(201);

    const unread = await api()
      .get("/api/v1/conversations?filter=unread")
      .set(bearer(businessToken))
      .expect(200);
    expect(unread.body.data.map((c: { id: string }) => c.id)).toContain(conversationId);

    const notes = await api().get("/api/v1/notifications").set(bearer(businessToken)).expect(200);
    const note = notes.body.data.find((n: { type: string }) => n.type === "NEW_MESSAGE");
    expect(note.link).toBe(`/business/messages?c=${conversationId}`);

    await api()
      .post(`/api/v1/conversations/${conversationId}/read`)
      .set(bearer(businessToken))
      .expect(200);
    const after = await api()
      .get("/api/v1/conversations?filter=unread")
      .set(bearer(businessToken))
      .expect(200);
    expect(after.body.data.map((c: { id: string }) => c.id)).not.toContain(conversationId);

    await api()
      .post(`/api/v1/conversations/${conversationId}/messages`)
      .set(bearer(businessToken))
      .send({ body: "Great, brief is in the contract." })
      .expect(201);
    const creatorNotes = await api()
      .get("/api/v1/notifications")
      .set(bearer(creatorToken))
      .expect(200);
    const creatorNote = creatorNotes.body.data.find(
      (n: { type: string }) => n.type === "NEW_MESSAGE",
    );
    expect(creatorNote.link).toBe(`/creator/messages?c=${conversationId}`);
  });

  it("counts connections and filters them by the other side's kind", async () => {
    await api()
      .post("/api/v1/connections")
      .set(bearer(creatorToken))
      .send({ businessId })
      .expect(201);

    const counts = await api()
      .get("/api/v1/connections/counts")
      .set(bearer(businessToken))
      .expect(200);
    expect(counts.body.data).toEqual({ accepted: 0, incoming: 1, outgoing: 0 });

    const creators = await api()
      .get("/api/v1/connections?status=PENDING&direction=incoming&kind=creator")
      .set(bearer(businessToken))
      .expect(200);
    expect(creators.body.data).toHaveLength(1);
    expect(creators.body.data[0].other).toMatchObject({
      kind: "creator",
      profileId: creatorId,
      handle: "socialtest",
    });
    const businesses = await api()
      .get("/api/v1/connections?status=PENDING&direction=incoming&kind=business")
      .set(bearer(businessToken))
      .expect(200);
    expect(businesses.body.data).toHaveLength(0);

    await api()
      .post(`/api/v1/connections/${creators.body.data[0].id}/accept`)
      .set(bearer(businessToken))
      .expect(200);
    const accepted = await api()
      .get("/api/v1/connections?status=ACCEPTED&kind=creator")
      .set(bearer(businessToken))
      .expect(200);
    expect(accepted.body.data).toHaveLength(1);
  });

  it("lists reviews received and given with a summary and contracts still to review", async () => {
    await prisma.contract.update({ where: { id: contractId }, data: { status: "APPROVED" } });

    const before = await api()
      .get("/api/v1/businesses/me/reviews/summary")
      .set(bearer(businessToken))
      .expect(200);
    expect(before.body.data.pending.map((p: { contractId: string }) => p.contractId)).toContain(
      contractId,
    );

    await api()
      .post(`/api/v1/contracts/${contractId}/review-creator`)
      .set(bearer(businessToken))
      .send({ rating: 5, text: "Brilliant work." })
      .expect(200);
    await api()
      .post(`/api/v1/contracts/${contractId}/review-business`)
      .set(bearer(creatorToken))
      .send({ rating: 4, text: "Clear brief, paid on time." })
      .expect(200);

    const received = await api()
      .get("/api/v1/businesses/me/reviews?direction=received")
      .set(bearer(businessToken))
      .expect(200);
    expect(received.body.data).toHaveLength(1);
    expect(received.body.data[0]).toMatchObject({
      contractId,
      contractTitle: "Social reel",
      rating: 4,
      text: "Clear brief, paid on time.",
      counterpart: { kind: "creator", profileId: creatorId, handle: "socialtest" },
    });
    const given = await api()
      .get("/api/v1/businesses/me/reviews?direction=given")
      .set(bearer(businessToken))
      .expect(200);
    expect(given.body.data[0]).toMatchObject({ rating: 5, counterpart: { kind: "creator" } });

    const summary = await api()
      .get("/api/v1/businesses/me/reviews/summary")
      .set(bearer(businessToken))
      .expect(200);
    expect(summary.body.data.received).toEqual({
      average: 4,
      count: 1,
      distribution: [0, 0, 0, 1, 0],
    });
    expect(summary.body.data.givenCount).toBe(1);
    expect(summary.body.data.pending).toEqual([]);

    const creatorReceived = await api()
      .get("/api/v1/creators/me/reviews?direction=received")
      .set(bearer(creatorToken))
      .expect(200);
    expect(creatorReceived.body.data[0]).toMatchObject({
      rating: 5,
      counterpart: { kind: "business", profileId: businessId, handle: "social-test-biz" },
    });

    // A creator cannot read the business endpoint.
    await api().get("/api/v1/businesses/me/reviews").set(bearer(creatorToken)).expect(403);
  });
});
