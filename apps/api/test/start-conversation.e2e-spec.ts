import { type NestExpressApplication } from "@nestjs/platform-express";
import request from "supertest";
import { PrismaService } from "../src/infra/prisma/prisma.service";
import { seed } from "../prisma/seed";
import { bearer, loginAs, testPhone } from "./utils/auth";
import { createTestApp } from "./utils/create-test-app";

const future = (days: number) => new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();

/** T13a: POST /conversations — relation gating, one per pair, context attach. */
describe("Start conversation (e2e)", () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;
  let businessToken: string;
  let creatorToken: string;
  let strangerCreatorToken: string;
  let creatorId: string;
  let strangerCreatorId: string;
  let businessId: string;

  const api = () => request(app.getHttpServer());

  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
    await seed(prisma);
    businessToken = (await loginAs(app, await testPhone(app), "BUSINESS")).accessToken;
    creatorToken = (await loginAs(app, await testPhone(app), "CREATOR")).accessToken;
    strangerCreatorToken = (await loginAs(app, await testPhone(app), "CREATOR")).accessToken;
    const me = await api().get("/api/v1/creators/me").set(bearer(creatorToken)).expect(200);
    creatorId = me.body.data.id;
    const stranger = await api()
      .get("/api/v1/creators/me")
      .set(bearer(strangerCreatorToken))
      .expect(200);
    strangerCreatorId = stranger.body.data.id;
    await prisma.creatorProfile.updateMany({
      where: { id: { in: [creatorId, strangerCreatorId] } },
      data: { status: "ACTIVE" },
    });
    const biz = await api().get("/api/v1/businesses/me").set(bearer(businessToken)).expect(200);
    businessId = biz.body.data.id;
  });

  afterAll(async () => {
    await app.close();
  });

  it("blocks a business from messaging a creator with no relation", async () => {
    const res = await api()
      .post("/api/v1/conversations")
      .set(bearer(businessToken))
      .send({ creatorId })
      .expect(403);
    expect(res.body.error.code).toBe("FORBIDDEN");
  });

  it("an offer unlocks the conversation and the pair gets exactly one", async () => {
    const offer = await api()
      .post("/api/v1/offers")
      .set(bearer(businessToken))
      .send({
        creatorId,
        title: "Chat unlock offer",
        brief: "An offer so the pair can talk.",
        deliverables: ["INSTA_POST"],
        amountPaise: 1_500_00,
        deliverBy: future(7),
      })
      .expect(201);

    const first = await api()
      .post("/api/v1/conversations")
      .set(bearer(businessToken))
      .send({ creatorId, context: { offerId: offer.body.data.id } })
      .expect(200);
    const second = await api()
      .post("/api/v1/conversations")
      .set(bearer(businessToken))
      .send({ creatorId })
      .expect(200);
    expect(second.body.data.id).toBe(first.body.data.id);

    const count = await prisma.conversation.count({ where: { creatorId, businessId } });
    expect(count).toBe(1);
  });

  it("the creator can also start (reusing the same conversation) and message flows masked", async () => {
    const started = await api()
      .post("/api/v1/conversations")
      .set(bearer(creatorToken))
      .send({ businessId })
      .expect(200);

    const sent = await api()
      .post(`/api/v1/conversations/${started.body.data.id}/messages`)
      .set(bearer(creatorToken))
      .send({ body: "Call me at 9876543210 about the offer" })
      .expect(201);
    expect(sent.body.data.body).not.toContain("9876543210");
  });

  it("a creator with no relation is blocked; validation needs exactly one side", async () => {
    await api()
      .post("/api/v1/conversations")
      .set(bearer(strangerCreatorToken))
      .send({ businessId })
      .expect(403);
    await api()
      .post("/api/v1/conversations")
      .set(bearer(businessToken))
      .send({ creatorId, businessId })
      .expect(422);
    await api().post("/api/v1/conversations").set(bearer(businessToken)).send({}).expect(422);
  });
});
