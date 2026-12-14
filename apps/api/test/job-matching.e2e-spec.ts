import { type NestExpressApplication } from "@nestjs/platform-express";
import request from "supertest";
import { PrismaService } from "../src/infra/prisma/prisma.service";
import { seed } from "../prisma/seed";
import { getQueueToken } from "@nestjs/bullmq";
import { type Queue } from "bullmq";
import { QUEUES } from "../src/infra/queue/queue.constants";
import { JOB_MATCH_JOB_NAME, JobMatchingService } from "../src/modules/jobs/job-matching.service";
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
    // Matches are capped per job and ranked by followers; the shared e2e DB accumulates
    // many zero-follower creators, so rank this suite's creators first.
    await prisma.creatorProfile.update({
      where: { id },
      data: { status: "ACTIVE", cityId, totalFollowers: 2_000_000_000 },
    });
    await prisma.creatorProfileCategory.create({ data: { creatorId: id, categoryId } });
    await prisma.creatorRate.create({
      data: { creatorId: id, deliverable: "INSTA_REEL", pricePaise: ratePaise },
    });
    return { token: login.accessToken, userId: login.userId, id };
  }

  /** Alerts about one specific job (queued alerts from other suites may reach these users). */
  async function jobMatchCount(userId: string, jobId: string): Promise<number> {
    return prisma.notification.count({
      where: { userId, type: "JOB_MATCH", link: `/creator/jobs/${jobId}` },
    });
  }

  /** The scheduled-queue worker sends the alerts; wait for its job to finish rather than racing it. */
  async function waitForMatchJob(jobId: string): Promise<void> {
    const queue = app.get<Queue>(getQueueToken(QUEUES.SCHEDULED));
    for (let i = 0; i < 300; i += 1) {
      // removeOnComplete: the job disappears once every alert is written.
      const job = await queue.getJob(`${JOB_MATCH_JOB_NAME}-${jobId}`);
      if (!job) return;
      if (await job.isFailed()) throw new Error(`job-match failed: ${job.failedReason}`);
      await new Promise((r) => setTimeout(r, 100));
    }
    throw new Error("job-match never finished");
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
    await prisma.creatorProfile.updateMany({
      where: { userId: { in: [matchUserId, otherCityUserId] } },
      data: { totalFollowers: 0 },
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
    await waitForMatchJob(jobId);
    // A retry of the same job is a no-op.
    expect(await matching.notifyMatches(jobId)).toEqual({ notified: 0 });

    expect(await jobMatchCount(matchUserId, jobId)).toBe(1);
    expect(await jobMatchCount(otherCityUserId, jobId)).toBe(0);
  });

  it("a remote job alerts both; a budget below every rate alerts nobody", async () => {
    const remote = await postJob("Remote reel", null);
    await waitForMatchJob(remote);
    expect(await jobMatchCount(otherCityUserId, remote)).toBe(1);
    expect(await jobMatchCount(matchUserId, remote)).toBe(1);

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
    // Other suites' creators (no or low rates) may match; ours charge more than the budget.
    await matching.notifyMatches(cheap.id);
    expect(await jobMatchCount(matchUserId, cheap.id)).toBe(0);
    expect(await jobMatchCount(otherCityUserId, cheap.id)).toBe(0);
  });

  it("the creator's Jobs for you uses the same matcher", async () => {
    const res = await api()
      .get("/api/v1/creators/me/dashboard")
      .set(bearer(otherCityToken))
      .expect(200);
    const titles = res.body.data.jobsForYou.map((j: { title: string }) => j.title);
    expect(titles).toContain("Remote reel");
    expect(titles).not.toContain("City A reel");
    // Same public card shape as /jobs, so the card links to the public page.
    const card = res.body.data.jobsForYou[0];
    expect(card.slug).toEqual(expect.any(String));
    expect(card.creatorTypes).toEqual(expect.any(Array));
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
    expect(list.body.data[0].slug).toEqual(expect.any(String));
    expect(list.body.data[0].status).toBe("OPEN");
    const ids = await api()
      .get("/api/v1/creators/me/saved-jobs/ids")
      .set(bearer(matchToken))
      .expect(200);
    expect(ids.body.data).toEqual([jobId]);

    await api().delete(`/api/v1/jobs/${jobId}/save`).set(bearer(matchToken)).expect(200);
    const empty = await api()
      .get("/api/v1/creators/me/saved-jobs")
      .set(bearer(matchToken))
      .expect(200);
    expect(empty.body.data).toHaveLength(0);

    await api().post(`/api/v1/jobs/${jobId}/save`).set(bearer(businessToken)).expect(403);
  });
});
