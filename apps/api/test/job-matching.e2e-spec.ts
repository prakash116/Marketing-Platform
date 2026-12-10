import { type NestExpressApplication } from "@nestjs/platform-express";
import request from "supertest";
import { PrismaService } from "../src/infra/prisma/prisma.service";
import { seed } from "../prisma/seed";
import { JobMatchingService } from "../src/modules/jobs/job-matching.service";
import { bearer, loginAs, testPhone } from "./utils/auth";
import { createTestApp } from "./utils/create-test-app";

const DAY_MS = 24 * 60 * 60 * 1000;
const future = (days: number) => new Date(Date.now() + days * DAY_MS).toISOString();

/** T16b: JOB_MATCH alerts on publish, one shared matcher, saved jobs. */
describe("Job matching + saved jobs (e2e)", () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;
  let matching: JobMatchingService;
  let businessToken: string;
  let matchToken: string;
  let otherCityToken: string;
  let matchUserId: string;
  let otherCityUserId: string;
  let cityA: string;
  let cityB: string;
  let categoryId: string;

  const api = () => request(app.getHttpServer());

  async function creator(cityId: string, ratePaise: number) {
    const login = await loginAs(app, await testPhone(app), "CREATOR");
    const me = await api().get("/api/v1/creators/me").set(bearer(login.accessToken)).expect(200);
    const id = me.body.data.id as string;
    await prisma.creatorProfile.update({ where: { id }, data: { status: "ACTIVE", cityId } });
    await prisma.creatorProfileCategory.create({ data: { creatorId: id, categoryId } });
    await prisma.creatorRate.create({
      data: { creatorId: id, deliverable: "INSTA_REEL", pricePaise: ratePaise },
    });
    return { token: login.accessToken, userId: login.userId, id };
  }

  async function jobMatchCount(userId: string): Promise<number> {
    return prisma.notification.count({ where: { userId, type: "JOB_MATCH" } });
  }

  /** The scheduled-queue worker sends the alerts; wait for them rather than racing it. */
  async function waitForAlert(userId: string, jobId: string): Promise<void> {
    for (let i = 0; i < 50; i += 1) {
      const n = await prisma.notification.count({
        where: { userId, type: "JOB_MATCH", link: `/creator/jobs/${jobId}` },
      });
      if (n > 0) return;
      await new Promise((r) => setTimeout(r, 100));
    }
    throw new Error("JOB_MATCH alert never arrived");
  }

  async function postJob(title: string, cityId: string | null, draft = false): Promise<string> {
    const res = await api()
      .post("/api/v1/business/jobs")
      .set(bearer(businessToken))
      .send({
        title,
        description: `${title} — posted to test matching alerts.`,
        deliverables: ["INSTA_REEL"],
        categoryIds: [categoryId],
        ...(cityId ? { cityId } : {}),
        budgetMinPaise: 1_000_00,
        budgetMaxPaise: 5_000_00,
        creatorsNeeded: 1,
        applyBy: future(5),
        deliverBy: future(20),
        saveAsDraft: draft,
      })
      .expect(201);
    return res.body.data.id as string;
  }

  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
    matching = app.get(JobMatchingService);
    await seed(prisma);
    const cities = await prisma.city.findMany({ where: { isActive: true }, take: 2 });
    const [a, b] = cities;
    if (!a || !b) throw new Error("seed needs two cities");
    cityA = a.id;
    cityB = b.id;
    const category = await prisma.category.findFirstOrThrow({ where: { isActive: true } });
    categoryId = category.id;

    businessToken = (await loginAs(app, await testPhone(app), "BUSINESS")).accessToken;
    const match = await creator(cityA, 2_000_00);
    matchToken = match.token;
    matchUserId = match.userId;
    const other = await creator(cityB, 2_000_00);
    otherCityToken = other.token;
    otherCityUserId = other.userId;
  });

  afterAll(async () => {
    // Keep this suite's open jobs out of other suites' "Jobs for you".
    await prisma.job.updateMany({
      where: { title: { in: ["City A reel", "Remote reel", "Too cheap"] } },
      data: { status: "CLOSED" },
    });
    await app.close();
  });

  it("alerts creators in the job's city (not other cities) when a job is published", async () => {
    const jobId = await postJob("City A reel", cityA, true);
    // Drafts never alert.
    expect(await matching.notifyMatches(jobId)).toEqual({ notified: 0 });

    await api()
      .post(`/api/v1/business/jobs/${jobId}/publish`)
      .set(bearer(businessToken))
      .expect((r) => expect([200, 201]).toContain(r.status));
    await waitForAlert(matchUserId, jobId);
    // A retry of the same job is a no-op.
    expect(await matching.notifyMatches(jobId)).toEqual({ notified: 0 });

    expect(await jobMatchCount(matchUserId)).toBeGreaterThanOrEqual(1);
    expect(await jobMatchCount(otherCityUserId)).toBe(0);
  });

  it("a remote job alerts both; a budget below every rate alerts nobody", async () => {
    const before = await jobMatchCount(otherCityUserId);
    const remote = await postJob("Remote reel", null);
    await waitForAlert(otherCityUserId, remote);
    expect(await jobMatchCount(otherCityUserId)).toBe(before + 1);

    const cheap = await prisma.job.create({
      data: {
        businessId: (await prisma.job.findUniqueOrThrow({ where: { id: remote } })).businessId,
        title: "Too cheap",
        description: "Budget below every creator's rate.",
        deliverables: ["INSTA_REEL"],
        categoryIds: [categoryId],
        creatorTypeIds: [],
        budgetMinPaise: 100_00,
        budgetMaxPaise: 500_00,
        creatorsNeeded: 1,
        applyBy: new Date(Date.now() + 5 * DAY_MS),
        deliverBy: new Date(Date.now() + 20 * DAY_MS),
        status: "OPEN",
      },
    });
    expect(await matching.notifyMatches(cheap.id)).toEqual({ notified: 0 });
  });

  it("the creator's Jobs for you uses the same matcher", async () => {
    const res = await api()
      .get("/api/v1/creators/me/dashboard")
      .set(bearer(otherCityToken))
      .expect(200);
    const titles = res.body.data.jobsForYou.map((j: { title: string }) => j.title);
    expect(titles).toContain("Remote reel");
    expect(titles).not.toContain("City A reel");
  });

  it("saves, lists and unsaves jobs", async () => {
    const jobId = (await prisma.job.findFirstOrThrow({ where: { title: "Remote reel" } })).id;
    await api().post(`/api/v1/jobs/${jobId}/save`).set(bearer(matchToken)).expect(200);
    await api().post(`/api/v1/jobs/${jobId}/save`).set(bearer(matchToken)).expect(200);
    const list = await api()
      .get("/api/v1/creators/me/saved-jobs")
      .set(bearer(matchToken))
      .expect(200);
    expect(list.body.data).toHaveLength(1);
    expect(list.body.data[0].title).toBe("Remote reel");
    expect(list.body.data[0].savedAt).toBeDefined();

    await api().delete(`/api/v1/jobs/${jobId}/save`).set(bearer(matchToken)).expect(200);
    const empty = await api()
      .get("/api/v1/creators/me/saved-jobs")
      .set(bearer(matchToken))
      .expect(200);
    expect(empty.body.data).toHaveLength(0);

    await api().post(`/api/v1/jobs/${jobId}/save`).set(bearer(businessToken)).expect(403);
  });
});
