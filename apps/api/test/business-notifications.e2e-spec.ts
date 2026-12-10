import { type NestExpressApplication } from "@nestjs/platform-express";
import { type AddressInfo } from "node:net";
import { io, type Socket } from "socket.io-client";
import request from "supertest";
import { PrismaService } from "../src/infra/prisma/prisma.service";
import { seed } from "../prisma/seed";
import { BusinessVerificationService } from "../src/modules/business/business-verification.service";
import { bearer, loginAs, testPhone } from "./utils/auth";
import { createTestApp } from "./utils/create-test-app";

const future = (days: number) => new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();

/** T14: business-facing notifications, live socket delivery, and the connections API. */
describe("Business notifications + connections (e2e)", () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;
  let baseUrl: string;
  let businessToken: string;
  let creatorToken: string;
  let creatorId: string;
  let businessId: string;

  const api = () => request(app.getHttpServer());

  async function typesFor(token: string): Promise<string[]> {
    const res = await api().get("/api/v1/notifications").set(bearer(token)).expect(200);
    return (res.body.data as { type: string }[]).map((n) => n.type);
  }

  async function postJob(title: string): Promise<string> {
    const res = await api()
      .post("/api/v1/business/jobs")
      .set(bearer(businessToken))
      .send({
        title,
        description: "A job created to check the notifications fire.",
        deliverables: ["INSTA_POST"],
        budgetMinPaise: 1_000_00,
        budgetMaxPaise: 2_000_00,
        creatorsNeeded: 1,
        applyBy: future(5),
        deliverBy: future(15),
      })
      .expect(201);
    return res.body.data.id as string;
  }

  beforeAll(async () => {
    app = await createTestApp();
    await app.listen(0, "127.0.0.1");
    const { port } = app.getHttpServer().address() as AddressInfo;
    baseUrl = `http://127.0.0.1:${port}`;
    prisma = app.get(PrismaService);
    await seed(prisma);
    businessToken = (await loginAs(app, await testPhone(app), "BUSINESS")).accessToken;
    creatorToken = (await loginAs(app, await testPhone(app), "CREATOR")).accessToken;
    const me = await api().get("/api/v1/creators/me").set(bearer(creatorToken)).expect(200);
    creatorId = me.body.data.id;
    await prisma.creatorProfile.update({
      where: { id: creatorId },
      data: { status: "ACTIVE", username: "notifyme", displayName: "Notify Me" },
    });
    const biz = await api().get("/api/v1/businesses/me").set(bearer(businessToken)).expect(200);
    businessId = biz.body.data.id;
  });

  afterAll(async () => {
    await app.close();
  });

  it("an application notifies the business live over the socket (NEW_APPLICATION)", async () => {
    const jobId = await postJob("Live notify job");
    const socket: Socket = io(`${baseUrl}/realtime`, {
      transports: ["websocket"],
      forceNew: true,
      auth: { token: businessToken },
    });
    try {
      await new Promise<void>((resolve, reject) => {
        socket.on("connect_error", reject);
        socket.on("connect", () => resolve());
      });
      const live = new Promise<{ type: string }>((resolve, reject) => {
        const timer = setTimeout(() => reject(new Error("no notification:new")), 5_000);
        socket.on("notification:new", (n: { type: string }) => {
          clearTimeout(timer);
          resolve(n);
        });
      });
      await api()
        .post(`/api/v1/jobs/${jobId}/apply`)
        .set(bearer(creatorToken))
        .send({ message: "I would love to work on this.", quotePaise: 1_500_00 })
        .expect(200);
      const event = await live;
      expect(event.type).toBe("NEW_APPLICATION");
    } finally {
      socket.disconnect();
    }
  });

  it("invite accepted / declined notify the business", async () => {
    const jobA = await postJob("Invite accept job");
    const jobB = await postJob("Invite decline job");
    for (const jobId of [jobA, jobB]) {
      await api()
        .post(`/api/v1/business/jobs/${jobId}/invites`)
        .set(bearer(businessToken))
        .send({ creatorId, message: "Join us" })
        .expect((r) => expect([200, 201]).toContain(r.status));
    }
    const invites = await prisma.jobInvite.findMany({ where: { creatorId } });
    const inviteA = invites.find((i) => i.jobId === jobA)!;
    const inviteB = invites.find((i) => i.jobId === jobB)!;
    await api()
      .post(`/api/v1/invites/${inviteA.id}/accept`)
      .set(bearer(creatorToken))
      .expect((r) => expect([200, 201]).toContain(r.status));
    await api()
      .post(`/api/v1/invites/${inviteB.id}/decline`)
      .set(bearer(creatorToken))
      .expect((r) => expect([200, 201]).toContain(r.status));

    const types = await typesFor(businessToken);
    expect(types).toEqual(expect.arrayContaining(["INVITE_ACCEPTED", "INVITE_DECLINED"]));
  });

  it("a delivery notifies the business (DELIVERY_SUBMITTED)", async () => {
    const offer = await api()
      .post("/api/v1/offers")
      .set(bearer(businessToken))
      .send({
        creatorId,
        title: "Delivery notify",
        brief: "Deliver something.",
        deliverables: ["INSTA_POST"],
        amountPaise: 1_000_00,
        deliverBy: future(7),
      })
      .expect(201);
    const accepted = await api()
      .post(`/api/v1/offers/${offer.body.data.id}/accept`)
      .set(bearer(creatorToken))
      .expect(200);
    const contractId = accepted.body.data.contractId as string;
    await prisma.contract.update({ where: { id: contractId }, data: { status: "ACTIVE" } });
    await api()
      .post(`/api/v1/contracts/${contractId}/deliveries`)
      .set(bearer(creatorToken))
      .send({ links: ["https://instagram.com/p/xyz"], note: "Done" })
      .expect(201);
    expect(await typesFor(businessToken)).toContain("DELIVERY_SUBMITTED");
  });

  it("a verification decision notifies the business", async () => {
    await prisma.businessVerificationRequest.create({
      data: { businessId, proofMediaIds: [], status: "PENDING" },
    });
    await app.get(BusinessVerificationService).review(businessId, "REJECT", null, "Blurry proof");
    expect(await typesFor(businessToken)).toContain("BUSINESS_VERIFICATION_RESULT");
  });

  it("connections: request -> CONNECTION_REQUEST, accept -> CONNECTION_ACCEPTED, counted", async () => {
    const req = await api()
      .post("/api/v1/connections")
      .set(bearer(creatorToken))
      .send({ businessId, message: "Loved working together" })
      .expect(201);
    expect(req.body.data.status).toBe("PENDING");
    expect(req.body.data.other.kind).toBe("business");

    await api()
      .post("/api/v1/connections")
      .set(bearer(creatorToken))
      .send({ businessId })
      .expect(409);

    const incoming = await api()
      .get("/api/v1/connections?status=PENDING&direction=incoming")
      .set(bearer(businessToken))
      .expect(200);
    expect(incoming.body.data).toHaveLength(1);
    expect(await typesFor(businessToken)).toContain("CONNECTION_REQUEST");

    const dash = await api()
      .get("/api/v1/businesses/me/dashboard")
      .set(bearer(businessToken))
      .expect(200);
    const kinds = dash.body.data.pendingActions.map((a: { kind: string }) => a.kind);
    expect(kinds).toContain("CONNECTION_REQUEST");

    await api()
      .post(`/api/v1/connections/${req.body.data.id}/accept`)
      .set(bearer(businessToken))
      .expect(200);
    expect(await typesFor(creatorToken)).toContain("CONNECTION_ACCEPTED");

    const mine = await api().get("/api/v1/connections").set(bearer(creatorToken)).expect(200);
    expect(mine.body.data).toHaveLength(1);
    const dash2 = await api()
      .get("/api/v1/businesses/me/dashboard")
      .set(bearer(businessToken))
      .expect(200);
    expect(dash2.body.data.stats.connections).toBe(1);
  });

  it("connections: only the addressee can accept; either side can remove", async () => {
    const otherToken = (await loginAs(app, await testPhone(app), "BUSINESS")).accessToken;
    const otherBiz = await api().get("/api/v1/businesses/me").set(bearer(otherToken)).expect(200);
    const req = await api()
      .post("/api/v1/connections")
      .set(bearer(creatorToken))
      .send({ businessId: otherBiz.body.data.id })
      .expect(201);
    await api()
      .post(`/api/v1/connections/${req.body.data.id}/accept`)
      .set(bearer(creatorToken))
      .expect(404);
    await api()
      .post(`/api/v1/connections/${req.body.data.id}/accept`)
      .set(bearer(otherToken))
      .expect(200);
    await api()
      .delete(`/api/v1/connections/${req.body.data.id}`)
      .set(bearer(otherToken))
      .expect(200);
    await api()
      .post("/api/v1/connections")
      .set(bearer(creatorToken))
      .send({ creatorId })
      .expect(422);
  });
});
