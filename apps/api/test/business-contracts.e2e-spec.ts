import { type NestExpressApplication } from "@nestjs/platform-express";
import request from "supertest";
import { PrismaService } from "../src/infra/prisma/prisma.service";
import { seed } from "../prisma/seed";
import { bearer, loginAs, testPhone } from "./utils/auth";
import { createTestApp } from "./utils/create-test-app";

const future = (days: number) => new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();

/** T8: contracts list, approve/request-revision endpoints, cancel-before-payment, disputes. */
describe("Business contracts (e2e)", () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;
  let businessToken: string;
  let otherBusinessToken: string;
  let creatorToken: string;
  let creatorId: string;
  let contractId: string;

  const api = () => request(app.getHttpServer());

  async function makeContractViaOffer(): Promise<string> {
    const offer = await api()
      .post("/api/v1/offers")
      .set(bearer(businessToken))
      .send({
        creatorId,
        title: "Menu shoot",
        brief: "Shoot our new menu for Instagram.",
        deliverables: ["INSTA_POST"],
        amountPaise: 5_000_00,
        deliverBy: future(10),
      })
      .expect(201);
    const accepted = await api()
      .post(`/api/v1/offers/${offer.body.data.id}/accept`)
      .set(bearer(creatorToken))
      .expect(200);
    return accepted.body.data.contractId as string;
  }

  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
    await seed(prisma);
    businessToken = (await loginAs(app, await testPhone(app), "BUSINESS")).accessToken;
    otherBusinessToken = (await loginAs(app, await testPhone(app), "BUSINESS")).accessToken;
    creatorToken = (await loginAs(app, await testPhone(app), "CREATOR")).accessToken;
    const me = await api().get("/api/v1/creators/me").set(bearer(creatorToken)).expect(200);
    creatorId = me.body.data.id;
    await prisma.creatorProfile.update({
      where: { id: creatorId },
      data: { status: "ACTIVE", username: "contractme", displayName: "Contract Me" },
    });
    contractId = await makeContractViaOffer();
  });

  afterAll(async () => {
    await app.close();
  });

  it("lists my contracts with status and creator filters; others see nothing", async () => {
    const all = await api()
      .get("/api/v1/businesses/me/contracts")
      .set(bearer(businessToken))
      .expect(200);
    expect(all.body.data.map((c: { id: string }) => c.id)).toContain(contractId);
    expect(all.body.data[0].title).toBe("Menu shoot");

    const filtered = await api()
      .get(`/api/v1/businesses/me/contracts?status=AWAITING_PAYMENT&creatorId=${creatorId}`)
      .set(bearer(businessToken))
      .expect(200);
    expect(filtered.body.data.length).toBeGreaterThan(0);

    const other = await api()
      .get("/api/v1/businesses/me/contracts")
      .set(bearer(otherBusinessToken))
      .expect(200);
    expect(other.body.data).toHaveLength(0);
    await api()
      .post(`/api/v1/contracts/${contractId}/cancel`)
      .set(bearer(otherBusinessToken))
      .expect(404);
  });

  it("approve and dispute are refused while awaiting payment; revision needs feedback", async () => {
    await api()
      .post(`/api/v1/contracts/${contractId}/approve`)
      .set(bearer(businessToken))
      .expect(422);
    await api()
      .post(`/api/v1/contracts/${contractId}/request-revision`)
      .set(bearer(businessToken))
      .send({})
      .expect(422);
    await api()
      .post(`/api/v1/contracts/${contractId}/dispute`)
      .set(bearer(businessToken))
      .send({ reason: "Creator unresponsive for a week" })
      .expect(422);
  });

  it("walks delivered -> revision (max 2) -> approve with valid transitions only", async () => {
    await prisma.contract.update({ where: { id: contractId }, data: { status: "ACTIVE" } });
    await api()
      .post(`/api/v1/contracts/${contractId}/deliveries`)
      .set(bearer(creatorToken))
      .send({ links: ["https://instagram.com/p/abc"], note: "First cut" })
      .expect(201);

    await api()
      .post(`/api/v1/contracts/${contractId}/request-revision`)
      .set(bearer(businessToken))
      .send({ feedback: "Please brighten the thumbnails" })
      .expect(200);

    await api()
      .post(`/api/v1/contracts/${contractId}/deliveries`)
      .set(bearer(creatorToken))
      .send({ links: ["https://instagram.com/p/abc2"], note: "Second cut" })
      .expect(201);
    await api()
      .post(`/api/v1/contracts/${contractId}/request-revision`)
      .set(bearer(businessToken))
      .send({ feedback: "One more tweak to the caption please" })
      .expect(200);

    await api()
      .post(`/api/v1/contracts/${contractId}/deliveries`)
      .set(bearer(creatorToken))
      .send({ links: ["https://instagram.com/p/abc3"], note: "Third cut" })
      .expect(201);
    const third = await api()
      .post(`/api/v1/contracts/${contractId}/request-revision`)
      .set(bearer(businessToken))
      .send({ feedback: "Again" })
      .expect(422);
    expect(third.body.error.code).toBe("REVISION_LIMIT_REACHED");

    await api()
      .post(`/api/v1/contracts/${contractId}/approve`)
      .set(bearer(businessToken))
      .expect(200);
    const row = await prisma.contract.findUniqueOrThrow({ where: { id: contractId } });
    expect(row.status).toBe("APPROVED");
  });

  it("cancel works only before payment", async () => {
    await api()
      .post(`/api/v1/contracts/${contractId}/cancel`)
      .set(bearer(businessToken))
      .expect(409);
    const fresh = await makeContractViaOffer();
    await api().post(`/api/v1/contracts/${fresh}/cancel`).set(bearer(businessToken)).expect(200);
    const row = await prisma.contract.findUniqueOrThrow({ where: { id: fresh } });
    expect(row.status).toBe("CANCELLED");

    const notifications = await api()
      .get("/api/v1/notifications")
      .set(bearer(creatorToken))
      .expect(200);
    expect(notifications.body.data.some((n: { type: string }) => n.type === "WORK_UPDATE")).toBe(
      true,
    );
  });

  it("raises a dispute from an active contract and stores it OPEN", async () => {
    const fresh = await makeContractViaOffer();
    await prisma.contract.update({ where: { id: fresh }, data: { status: "ACTIVE" } });
    await api()
      .post(`/api/v1/contracts/${fresh}/dispute`)
      .set(bearer(businessToken))
      .send({ reason: "No response from the creator for ten days" })
      .expect(200);
    const dispute = await prisma.contractDispute.findFirstOrThrow({ where: { contractId: fresh } });
    expect(dispute.status).toBe("OPEN");
    const row = await prisma.contract.findUniqueOrThrow({ where: { id: fresh } });
    expect(row.status).toBe("DISPUTED");
    const notifications = await api()
      .get("/api/v1/notifications")
      .set(bearer(creatorToken))
      .expect(200);
    expect(notifications.body.data.some((n: { type: string }) => n.type === "DISPUTE_UPDATE")).toBe(
      true,
    );
  });

  it("the contract timeline records the status changes", async () => {
    const view = await api()
      .get(`/api/v1/contracts/${contractId}`)
      .set(bearer(businessToken))
      .expect(200);
    const statuses = view.body.data.timeline.map((t: { status: string }) => t.status);
    expect(statuses).toEqual(expect.arrayContaining(["REVISION_REQUESTED", "APPROVED"]));
  });

  it("T24: tab filter, summary counts and the creator list", async () => {
    const fresh = await makeContractViaOffer();
    const tab = await api()
      .get("/api/v1/businesses/me/contracts?tab=payment")
      .set(bearer(businessToken))
      .expect(200);
    expect(tab.body.data.map((c: { id: string }) => c.id)).toContain(fresh);
    const review = await api()
      .get("/api/v1/businesses/me/contracts?tab=review")
      .set(bearer(businessToken))
      .expect(200);
    expect(review.body.data.map((c: { id: string }) => c.id)).not.toContain(fresh);

    const summary = await api()
      .get(`/api/v1/businesses/me/contracts/summary?creatorId=${creatorId}`)
      .set(bearer(businessToken))
      .expect(200);
    const { counts, creators } = summary.body.data;
    expect(counts.payment).toBeGreaterThanOrEqual(1);
    expect(counts.all).toBe(
      counts.payment + counts.in_progress + counts.review + counts.completed + counts.closed,
    );
    expect(creators).toEqual([{ id: creatorId, name: "Contract Me" }]);
    const none = await api()
      .get("/api/v1/businesses/me/contracts/summary")
      .set(bearer(otherBusinessToken))
      .expect(200);
    expect(none.body.data.counts.all).toBe(0);
  });

  it("T24: creator progress updates (with images) show on the business contract view", async () => {
    const id = await makeContractViaOffer();
    // Before payment there is nothing to report on.
    await api()
      .post(`/api/v1/contracts/${id}/updates`)
      .set(bearer(creatorToken))
      .send({ note: "Started planning" })
      .expect(422);
    await prisma.contract.update({ where: { id }, data: { status: "ACTIVE" } });

    const creator = await prisma.creatorProfile.findUniqueOrThrow({ where: { id: creatorId } });
    const media = await prisma.mediaFile.create({
      data: {
        ownerId: creator.userId,
        key: `t24/${id}/raw.jpg`,
        mimeType: "image/jpeg",
        sizeBytes: 1000,
        status: "READY",
        purpose: "SAMPLE",
        variants: {
          main: { key: `t24/${id}/main.webp`, width: 800, height: 800 },
          thumb: { key: `t24/${id}/thumb.webp`, width: 200, height: 200 },
        },
      },
    });
    const posted = await api()
      .post(`/api/v1/contracts/${id}/updates`)
      .set(bearer(creatorToken))
      .send({ note: "Shot the first two dishes", mediaIds: [media.id] })
      .expect(201);
    expect(posted.body.data.media[0].thumbUrl).toContain("thumb.webp");
    // Only the creator on the contract may post; a business cannot.
    await api()
      .post(`/api/v1/contracts/${id}/updates`)
      .set(bearer(businessToken))
      .send({ note: "nope" })
      .expect(403);

    const view = await api().get(`/api/v1/contracts/${id}`).set(bearer(businessToken)).expect(200);
    const c = view.body.data;
    expect(c.brief).toBe("Shoot our new menu for Instagram.");
    expect(c.deliverables).toEqual(["INSTA_POST"]);
    expect(c.creator).toMatchObject({
      id: creatorId,
      displayName: "Contract Me",
      isVerified: false,
    });
    expect(c.updates).toHaveLength(1);
    expect(c.updates[0]).toMatchObject({ note: "Shot the first two dishes" });
    expect(c.updates[0].media[0].url).toContain("main.webp");
    expect(c.conversationId).toEqual(expect.any(String));
    expect(c.dispute).toBeNull();

    await api()
      .post(`/api/v1/contracts/${id}/dispute`)
      .set(bearer(businessToken))
      .send({ reason: "The creator stopped replying for two weeks." })
      .expect(200);
    const disputed = await api()
      .get(`/api/v1/contracts/${id}`)
      .set(bearer(businessToken))
      .expect(200);
    expect(disputed.body.data.dispute).toMatchObject({ status: "OPEN", raisedBy: "BUSINESS" });

    const notes = await prisma.notification.findMany({
      where: { type: "WORK_UPDATE", link: `/business/contracts/${id}` },
    });
    expect(notes).toHaveLength(1);
  });
});
