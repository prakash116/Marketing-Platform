import { type NestExpressApplication } from "@nestjs/platform-express";
import request from "supertest";
import { PrismaService } from "../src/infra/prisma/prisma.service";
import { seed } from "../prisma/seed";
import { bearer, loginAs, testPhone } from "./utils/auth";
import { createTestApp } from "./utils/create-test-app";
import { PublicJobsService } from "../src/modules/jobs/public-jobs.service";

const DAY_MS = 24 * 60 * 60 * 1000;
const future = (days: number) => new Date(Date.now() + days * DAY_MS).toISOString();

interface Card {
  id: string;
  slug: string;
  title: string;
  budgetMaxPaise: number;
}

/** T16a: public jobs board — visibility, filters, sorts, slugs, viewer state, no private data. */
describe("Public jobs (e2e)", () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;
  let businessToken: string;
  let creatorToken: string;
  let businessId: string;
  let cityId: string;
  let creatorType: { id: string; name: string };
  const ids: Record<string, string> = {};

  const api = () => request(app.getHttpServer());
  const titles = (body: { data: Card[] }) => body.data.map((c) => c.title);

  async function postJob(
    title: string,
    extra: Partial<{
      cityId: string;
      budgetMinPaise: number;
      budgetMaxPaise: number;
      applyBy: string;
      creatorTypeIds: string[];
    }> = {},
  ): Promise<string> {
    const res = await api()
      .post("/api/v1/business/jobs")
      .set(bearer(businessToken))
      .send({
        title,
        description: `${title} — a job on the public board for testing filters.`,
        deliverables: ["INSTA_REEL"],
        budgetMinPaise: 1_000_00,
        budgetMaxPaise: 2_000_00,
        creatorsNeeded: 1,
        applyBy: future(5),
        deliverBy: future(20),
        ...extra,
      })
      .expect(201);
    return res.body.data.id as string;
  }

  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
    await seed(prisma);
    businessToken = (await loginAs(app, await testPhone(app), "BUSINESS")).accessToken;
    creatorToken = (await loginAs(app, await testPhone(app), "CREATOR")).accessToken;
    const me = await api().get("/api/v1/creators/me").set(bearer(creatorToken)).expect(200);
    await prisma.creatorProfile.update({
      where: { id: me.body.data.id },
      data: { status: "ACTIVE" },
    });
    const biz = await api().get("/api/v1/businesses/me").set(bearer(businessToken)).expect(200);
    businessId = biz.body.data.id;
    await prisma.businessProfile.update({
      where: { id: businessId },
      data: {
        status: "ACTIVE",
        slug: "board-co",
        businessName: "Board Co",
        gstin: "29ABCDE1234F1Z5",
        addressLine: "7 Hidden Road",
      },
    });
    const city = await prisma.city.findFirstOrThrow({ where: { isActive: true } });
    cityId = city.id;
    creatorType = await prisma.creatorType.findFirstOrThrow({ select: { id: true, name: true } });

    ids.cheap = await postJob("Cheap remote reel", {
      budgetMinPaise: 500_00,
      budgetMaxPaise: 900_00,
      creatorTypeIds: [creatorType.id],
    });
    ids.pricey = await postJob("Pricey city reel", {
      cityId,
      budgetMinPaise: 10_000_00,
      budgetMaxPaise: 20_000_00,
      applyBy: future(2),
    });
    ids.draft = (
      await api()
        .post("/api/v1/business/jobs")
        .set(bearer(businessToken))
        .send({
          title: "Draft never public",
          description: "Drafts must never appear on the public board at all.",
          deliverables: ["INSTA_REEL"],
          budgetMinPaise: 1_000_00,
          budgetMaxPaise: 2_000_00,
          creatorsNeeded: 1,
          applyBy: future(5),
          deliverBy: future(20),
          saveAsDraft: true,
        })
        .expect(201)
    ).body.data.id;
  });

  afterAll(async () => {
    await app.close();
  });

  it("lists open jobs without login, hiding drafts and private business data", async () => {
    const res = await api().get("/api/v1/public/jobs").expect(200);
    expect(titles(res.body)).toEqual(
      expect.arrayContaining(["Cheap remote reel", "Pricey city reel"]),
    );
    expect(titles(res.body)).not.toContain("Draft never public");
    const raw = JSON.stringify(res.body.data);
    expect(raw).not.toContain("29ABCDE1234F1Z5");
    expect(raw).not.toContain("Hidden Road");
    const card = res.body.data.find((c: Card) => c.id === ids.cheap);
    expect(card.slug).toBe(`${ids.cheap}-cheap-remote-reel`);
    expect(card.business.slug).toBe("board-co");
    expect(card.creatorTypes).toEqual([creatorType.name]);
    // The count follows the filters, not the page size.
    expect(res.body.meta.total).toBeGreaterThanOrEqual(2);
    const one = await api().get("/api/v1/public/jobs?q=cheap&limit=1").expect(200);
    expect(one.body.meta.total).toBe(1);
  });

  it("filters by city, remote, budget and query", async () => {
    const byCity = await api().get(`/api/v1/public/jobs?cityId=${cityId}`).expect(200);
    expect(titles(byCity.body)).toEqual(["Pricey city reel"]);

    const remote = await api().get("/api/v1/public/jobs?remote=true").expect(200);
    expect(titles(remote.body)).toContain("Cheap remote reel");
    expect(titles(remote.body)).not.toContain("Pricey city reel");

    const budget = await api().get("/api/v1/public/jobs?budgetMin=1000000").expect(200);
    expect(titles(budget.body)).toEqual(["Pricey city reel"]);

    const q = await api().get("/api/v1/public/jobs?q=cheap").expect(200);
    expect(titles(q.body)).toEqual(["Cheap remote reel"]);

    const recent = await api().get("/api/v1/public/jobs?postedWithin=24h").expect(200);
    expect(recent.body.data.length).toBeGreaterThanOrEqual(2);
  });

  it("sorts by budget and by apply-by date", async () => {
    const budget = await api().get("/api/v1/public/jobs?sort=budget_high").expect(200);
    expect(budget.body.data[0].id).toBe(ids.pricey);
    const applyBy = await api().get("/api/v1/public/jobs?sort=apply_by").expect(200);
    expect(applyBy.body.data[0].id).toBe(ids.pricey);
  });

  it("serves a job page by slug or id with viewer state", async () => {
    const anon = await api().get(`/api/v1/public/jobs/${ids.cheap}-cheap-remote-reel`).expect(200);
    expect(anon.body.data.description).toContain("Cheap remote reel");
    expect(anon.body.data.viewer).toEqual({
      isOwner: false,
      canApply: false,
      alreadyApplied: false,
      saved: false,
    });
    expect(anon.body.data.referenceFiles).toEqual([]);

    const owner = await api()
      .get(`/api/v1/public/jobs/${ids.cheap}`)
      .set(bearer(businessToken))
      .expect(200);
    expect(owner.body.data.viewer.isOwner).toBe(true);

    const before = await api()
      .get(`/api/v1/public/jobs/${ids.cheap}`)
      .set(bearer(creatorToken))
      .expect(200);
    expect(before.body.data.viewer.canApply).toBe(true);
    await api()
      .post(`/api/v1/jobs/${ids.cheap}/apply`)
      .set(bearer(creatorToken))
      .send({ message: "Count me in for this reel.", quotePaise: 800_00 })
      .expect(200);
    const after = await api()
      .get(`/api/v1/public/jobs/${ids.cheap}`)
      .set(bearer(creatorToken))
      .expect(200);
    expect(after.body.data.viewer).toEqual({
      isOwner: false,
      canApply: false,
      alreadyApplied: true,
      saved: false,
    });

    await api().get(`/api/v1/public/jobs/${ids.draft}`).expect(404);
  });

  it("serves the visitor state (with saved) and similar jobs for the browser", async () => {
    const anon = await api().get(`/api/v1/public/jobs/${ids.cheap}-x/viewer`).expect(200);
    expect(anon.body.data).toEqual({
      isOwner: false,
      canApply: false,
      alreadyApplied: false,
      saved: false,
    });

    await api().post(`/api/v1/jobs/${ids.pricey}/save`).set(bearer(creatorToken)).expect(200);
    const saved = await api()
      .get(`/api/v1/public/jobs/${ids.pricey}/viewer`)
      .set(bearer(creatorToken))
      .expect(200);
    expect(saved.body.data).toMatchObject({ saved: true, canApply: true });

    // Both jobs ask for an Instagram reel, so each is the other’s similar job; never itself.
    const similar = await api().get(`/api/v1/public/jobs/${ids.cheap}/similar`).expect(200);
    const similarIds = similar.body.data.map((c: Card) => c.id);
    expect(similarIds).toContain(ids.pricey);
    expect(similarIds).not.toContain(ids.cheap);
    expect(similarIds).not.toContain(ids.draft);
    expect(JSON.stringify(similar.body.data)).not.toContain("Hidden Road");

    await api().get(`/api/v1/public/jobs/${ids.draft}/viewer`).expect(404);
    await api().get(`/api/v1/public/jobs/${ids.draft}/similar`).expect(404);
  });

  it("closing a job removes it from the cached board and page at once", async () => {
    await api().get("/api/v1/public/jobs").expect(200); // warm
    await api().get(`/api/v1/public/jobs/${ids.pricey}`).expect(200); // warm
    await api()
      .post(`/api/v1/business/jobs/${ids.pricey}/close`)
      .set(bearer(businessToken))
      .expect((r) => expect([200, 201]).toContain(r.status));
    const res = await api().get("/api/v1/public/jobs").expect(200);
    expect(titles(res.body)).not.toContain("Pricey city reel");
    await api().get(`/api/v1/public/jobs/${ids.pricey}`).expect(404);
  });

  it("hides every job of a soft-deleted business", async () => {
    await prisma.businessProfile.update({
      where: { id: businessId },
      data: { deletedAt: new Date() },
    });
    await api()
      .delete("/api/v1/businesses/me")
      .set(bearer(businessToken))
      .send({})
      .expect((r) => expect([200, 404]).toContain(r.status));
    await prisma.job.updateMany({ where: { businessId }, data: { status: "OPEN" } });
    await app.get(PublicJobsService).bust();
    const res = await api().get("/api/v1/public/jobs").expect(200);
    expect(res.body.data.filter((c: Card) => Object.values(ids).includes(c.id))).toHaveLength(0);
  });
});
