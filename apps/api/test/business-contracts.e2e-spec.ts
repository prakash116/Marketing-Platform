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
});
