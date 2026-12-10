import { type NestExpressApplication } from "@nestjs/platform-express";
import request from "supertest";
import { PrismaService } from "../src/infra/prisma/prisma.service";
import { seed } from "../prisma/seed";
import { bearer, loginAs, testPhone } from "./utils/auth";
import { createTestApp } from "./utils/create-test-app";

const future = (days: number) => new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();

/** T10: reviews both ways after approval, one per contract, cached averages. */
describe("Reviews both ways (e2e)", () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;
  let businessToken: string;
  let creatorToken: string;
  let creatorId: string;
  let businessId: string;
  let contractId: string;

  const api = () => request(app.getHttpServer());

  async function makeContract(status: string): Promise<string> {
    const offer = await api()
      .post("/api/v1/offers")
      .set(bearer(businessToken))
      .send({
        creatorId,
        title: "Story set",
        brief: "Three stories for the weekend sale.",
        deliverables: ["INSTA_STORY"],
        amountPaise: 3_000_00,
        deliverBy: future(7),
      })
      .expect(201);
    const accepted = await api()
      .post(`/api/v1/offers/${offer.body.data.id}/accept`)
      .set(bearer(creatorToken))
      .expect(200);
    const id = accepted.body.data.contractId as string;
    await prisma.contract.update({ where: { id }, data: { status: status as never } });
    return id;
  }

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
      data: { status: "ACTIVE", username: "reviewme", displayName: "Review Me" },
    });
    const biz = await api().get("/api/v1/businesses/me").set(bearer(businessToken)).expect(200);
    businessId = biz.body.data.id;
    contractId = await makeContract("APPROVED");
  });

  afterAll(async () => {
    await app.close();
  });

  it("refuses reviews before the contract is approved", async () => {
    const active = await makeContract("ACTIVE");
    await api()
      .post(`/api/v1/contracts/${active}/review-creator`)
      .set(bearer(businessToken))
      .send({ rating: 5 })
      .expect(422);
    await api()
      .post(`/api/v1/contracts/${active}/review-business`)
      .set(bearer(creatorToken))
      .send({ rating: 5 })
      .expect(422);
  });

  it("business reviews the creator once; the creator's cached rating updates", async () => {
    await api()
      .post(`/api/v1/contracts/${contractId}/review-creator`)
      .set(bearer(businessToken))
      .send({ rating: 4, text: "Solid work, quick turnaround." })
      .expect(200);
    const dupe = await api()
      .post(`/api/v1/contracts/${contractId}/review-creator`)
      .set(bearer(businessToken))
      .send({ rating: 5 })
      .expect(409);
    expect(dupe.body.error.code).toBe("CONFLICT");

    const creator = await prisma.creatorProfile.findUniqueOrThrow({ where: { id: creatorId } });
    expect(creator.ratingAvg).toBe(4);
    expect(creator.ratingCount).toBe(1);
  });

  it("creator reviews the business once; the business's cached rating averages", async () => {
    await api()
      .post(`/api/v1/contracts/${contractId}/review-business`)
      .set(bearer(creatorToken))
      .send({ rating: 5, text: "Clear brief, paid on time." })
      .expect(200);

    const second = await makeContract("PAID_OUT");
    await api()
      .post(`/api/v1/contracts/${second}/review-business`)
      .set(bearer(creatorToken))
      .send({ rating: 4 })
      .expect(200);

    const business = await prisma.businessProfile.findUniqueOrThrow({ where: { id: businessId } });
    expect(business.ratingAvg).toBe(4.5);
    expect(business.ratingCount).toBe(2);
  });

  it("validates rating bounds and text length", async () => {
    const fresh = await makeContract("APPROVED");
    await api()
      .post(`/api/v1/contracts/${fresh}/review-creator`)
      .set(bearer(businessToken))
      .send({ rating: 6 })
      .expect(422);
    await api()
      .post(`/api/v1/contracts/${fresh}/review-business`)
      .set(bearer(creatorToken))
      .send({ rating: 3, text: "x".repeat(501) })
      .expect(422);
  });

  it("either party reads both reviews; outsiders get 404", async () => {
    const view = await api()
      .get(`/api/v1/contracts/${contractId}/reviews`)
      .set(bearer(creatorToken))
      .expect(200);
    expect(view.body.data.ofCreator.rating).toBe(4);
    expect(view.body.data.ofBusiness.rating).toBe(5);

    const strangerToken = (await loginAs(app, await testPhone(app), "BUSINESS")).accessToken;
    await api()
      .get(`/api/v1/contracts/${contractId}/reviews`)
      .set(bearer(strangerToken))
      .expect(404);
    await api()
      .post(`/api/v1/contracts/${contractId}/review-creator`)
      .set(bearer(strangerToken))
      .send({ rating: 1 })
      .expect(404);
  });
});
