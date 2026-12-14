import { type NestExpressApplication } from "@nestjs/platform-express";
import request from "supertest";
import { PrismaService } from "../src/infra/prisma/prisma.service";
import { seed } from "../prisma/seed";
import { BusinessDeletionService } from "../src/modules/business/business-deletion.service";
import { bearer, loginAs, testPhone } from "./utils/auth";
import { createTestApp } from "./utils/create-test-app";

const DAY_MS = 24 * 60 * 60 * 1000;
const future = (days: number) => new Date(Date.now() + days * DAY_MS).toISOString();

/** T15: logout-all, soft delete blockers, restore window, anonymisation. */
describe("Business settings + soft delete (e2e)", () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;
  let businessToken: string;
  let creatorToken: string;
  let creatorId: string;
  let businessId: string;

  const api = () => request(app.getHttpServer());

  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
    await seed(prisma);
    businessToken = (await loginAs(app, await testPhone(app), "BUSINESS")).accessToken;
    creatorToken = (await loginAs(app, await testPhone(app), "CREATOR")).accessToken;
    const me = await api().get("/api/v1/creators/me").set(bearer(creatorToken)).expect(200);
    creatorId = me.body.data.id;
    await prisma.creatorProfile.update({ where: { id: creatorId }, data: { status: "ACTIVE" } });
    const biz = await api().get("/api/v1/businesses/me").set(bearer(businessToken)).expect(200);
    businessId = biz.body.data.id;
    await prisma.businessProfile.update({
      where: { id: businessId },
      data: { slug: "goodbye-co", status: "ACTIVE", businessName: "Goodbye Co" },
    });
  });

  afterAll(async () => {
    await app.close();
  });

  it("logout-all revokes every refresh token", async () => {
    const phone = await testPhone(app);
    const first = await loginAs(app, phone, "BUSINESS");
    await api().post("/api/v1/auth/logout-all").set(bearer(first.accessToken)).expect(200);
    await api().post("/api/v1/auth/refresh").send({ refreshToken: first.refreshToken }).expect(401);
  });

  it("is blocked while a contract is active, listing the blockers", async () => {
    const offer = await api()
      .post("/api/v1/offers")
      .set(bearer(businessToken))
      .send({
        creatorId,
        title: "Blocking contract",
        brief: "Keeps the business from deleting.",
        deliverables: ["INSTA_POST"],
        amountPaise: 1_000_00,
        deliverBy: future(7),
      })
      .expect(201);
    const accepted = await api()
      .post(`/api/v1/offers/${offer.body.data.id}/accept`)
      .set(bearer(creatorToken))
      .expect(200);

    const status = await api()
      .get("/api/v1/businesses/me/deletion")
      .set(bearer(businessToken))
      .expect(200);
    expect(status.body.data.canDelete).toBe(false);
    expect(status.body.data.blockers.activeContracts).toBe(1);

    const blocked = await api()
      .delete("/api/v1/businesses/me")
      .set(bearer(businessToken))
      .send({})
      .expect(409);
    expect(blocked.body.error.code).toBe("ACCOUNT_DELETE_BLOCKED");

    await api()
      .post(`/api/v1/contracts/${accepted.body.data.contractId}/cancel`)
      .set(bearer(businessToken))
      .expect(200);
  });

  it("deletes: closes open jobs, withdraws offers, hides the public page", async () => {
    const job = await api()
      .post("/api/v1/business/jobs")
      .set(bearer(businessToken))
      .send({
        title: "Job to be closed",
        description: "Closed automatically when the business is deleted.",
        deliverables: ["INSTA_POST"],
        budgetMinPaise: 1_000_00,
        budgetMaxPaise: 2_000_00,
        creatorsNeeded: 1,
        applyBy: future(5),
        deliverBy: future(15),
      })
      .expect(201);
    const offer = await api()
      .post("/api/v1/offers")
      .set(bearer(businessToken))
      .send({
        creatorId,
        title: "Offer to be withdrawn",
        brief: "Withdrawn automatically on delete.",
        deliverables: ["INSTA_POST"],
        amountPaise: 1_000_00,
        deliverBy: future(7),
      })
      .expect(201);
    await api().get("/api/v1/public/businesses/goodbye-co").expect(200);

    const res = await api()
      .delete("/api/v1/businesses/me")
      .set(bearer(businessToken))
      .send({ reason: "Closing the shop" })
      .expect(200);
    expect(res.body.data.deletedAt).not.toBeNull();
    expect(res.body.data.restoreBy).not.toBeNull();

    const jobRow = await prisma.job.findUniqueOrThrow({ where: { id: job.body.data.id } });
    expect(jobRow.status).toBe("CLOSED");
    const offerRow = await prisma.offer.findUniqueOrThrow({ where: { id: offer.body.data.id } });
    expect(offerRow.status).toBe("WITHDRAWN");

    await api().get("/api/v1/public/businesses/goodbye-co").expect(404);
    await api().get("/api/v1/businesses/me").set(bearer(businessToken)).expect(404);
    await api().get("/api/v1/businesses/me/dashboard").set(bearer(businessToken)).expect(404);
    // The web app sends a deleted business to its restore screen from this flag.
    const me = await api().get("/api/v1/auth/me").set(bearer(businessToken)).expect(200);
    expect(me.body.data.profiles.business.deletedAt).toEqual(expect.any(String));
  });

  it("restores within 30 days", async () => {
    await api().post("/api/v1/businesses/me/restore").set(bearer(businessToken)).expect(200);
    await api().get("/api/v1/businesses/me").set(bearer(businessToken)).expect(200);
    await api().get("/api/v1/public/businesses/goodbye-co").expect(200);
    const me = await api().get("/api/v1/auth/me").set(bearer(businessToken)).expect(200);
    expect(me.body.data.profiles.business.deletedAt).toBeNull();
  });

  it("refuses restore after 30 days, then anonymises but keeps billing identity", async () => {
    await prisma.businessProfile.update({
      where: { id: businessId },
      data: {
        deletedAt: new Date(Date.now() - 31 * DAY_MS),
        legalName: "Goodbye Co Pvt Ltd",
        gstin: "29ABCDE1234F1Z5",
        tagline: "To be scrubbed",
      },
    });
    const late = await api()
      .post("/api/v1/businesses/me/restore")
      .set(bearer(businessToken))
      .expect(410);
    expect(late.body.error.code).toBe("RESTORE_WINDOW_EXPIRED");

    const result = await app.get(BusinessDeletionService).anonymizeExpired();
    expect(result.anonymized).toBeGreaterThanOrEqual(1);
    const row = await prisma.businessProfile.findUniqueOrThrow({ where: { id: businessId } });
    expect(row.anonymizedAt).not.toBeNull();
    expect(row.businessName).toBe("Deleted business");
    expect(row.slug).toBeNull();
    expect(row.tagline).toBeNull();
    expect(row.legalName).toBe("Goodbye Co Pvt Ltd");
    expect(row.gstin).toBe("29ABCDE1234F1Z5");
    // Contracts (financial records) survive.
    expect(await prisma.contract.count({ where: { businessId } })).toBeGreaterThan(0);
  });
});
