import { type JobStats } from "@aurevia/shared";
import { type NestExpressApplication } from "@nestjs/platform-express";
import request from "supertest";
import { PrismaService } from "../src/infra/prisma/prisma.service";
import { seed } from "../prisma/seed";
import { bearer, loginAs, testPhone } from "./utils/auth";
import { createTestApp } from "./utils/create-test-app";

const future = (days: number) => new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();

/** T16c: per-job views (unique per viewer per day), applications, shortlisted, hired. */
describe("Job stats (e2e)", () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;
  let businessToken: string;
  let jobId: string;
  const creators: { token: string; id: string }[] = [];

  const api = () => request(app.getHttpServer());
  const stats = async (): Promise<JobStats> => {
    const res = await api()
      .get(`/api/v1/business/jobs/${jobId}`)
      .set(bearer(businessToken))
      .expect(200);
    return (res.body as { data: { stats: JobStats } }).data.stats;
  };

  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
    await seed(prisma);
    businessToken = (await loginAs(app, await testPhone(app), "BUSINESS")).accessToken;
    const biz = await api().get("/api/v1/businesses/me").set(bearer(businessToken)).expect(200);
    await prisma.businessProfile.update({
      where: { id: biz.body.data.id },
      data: { status: "ACTIVE" },
    });
    for (let i = 0; i < 3; i += 1) {
      const login = await loginAs(app, await testPhone(app), "CREATOR");
      const me = await api().get("/api/v1/creators/me").set(bearer(login.accessToken)).expect(200);
      await prisma.creatorProfile.update({
        where: { id: me.body.data.id },
        data: { status: "ACTIVE" },
      });
      creators.push({ token: login.accessToken, id: me.body.data.id });
    }
    const job = await api()
      .post("/api/v1/business/jobs")
      .set(bearer(businessToken))
      .send({
        title: "Stats job",
        description: "A job whose funnel numbers are checked by the test.",
        deliverables: ["INSTA_POST"],
        budgetMinPaise: 1_000_00,
        budgetMaxPaise: 2_000_00,
        creatorsNeeded: 2,
        applyBy: future(5),
        deliverBy: future(20),
      })
      .expect(201);
    jobId = job.body.data.id;
  });

  afterAll(async () => {
    await prisma.job.update({ where: { id: jobId }, data: { status: "CLOSED" } });
    await app.close();
  });

  it("starts at zero", async () => {
    expect(await stats()).toEqual({ views: 0, applications: 0, shortlisted: 0, hired: 0 });
  });

  it("counts unique viewers per day; the owner and repeat views do not count", async () => {
    const [a, b] = creators;
    if (!a || !b) throw new Error("fixtures");
    await api().get(`/api/v1/jobs/${jobId}`).set(bearer(a.token)).expect(200);
    await api().get(`/api/v1/jobs/${jobId}`).set(bearer(a.token)).expect(200); // repeat
    await api().get(`/api/v1/public/jobs/${jobId}/viewer`).set(bearer(a.token)).expect(200); // same person
    await api().get(`/api/v1/public/jobs/${jobId}/viewer`).set(bearer(b.token)).expect(200);
    await api()
      .get(`/api/v1/public/jobs/${jobId}/viewer`)
      .set("user-agent", "stats-test-anon")
      .expect(200);
    await api().get(`/api/v1/public/jobs/${jobId}/viewer`).set(bearer(businessToken)).expect(200); // owner
    // The server-rendered page fetch (no token, the web server’s IP) is not a view.
    await api().get(`/api/v1/public/jobs/${jobId}`).set("user-agent", "ssr").expect(200);
    expect((await stats()).views).toBe(3);
  });

  it("tracks applications, shortlisted and hired; withdrawn applications drop out", async () => {
    for (const c of creators) {
      await api()
        .post(`/api/v1/jobs/${jobId}/apply`)
        .set(bearer(c.token))
        .send({ message: "Happy to take this on.", quotePaise: 1_500_00 })
        .expect(200);
    }
    const apps = await prisma.jobApplication.findMany({ where: { jobId } });
    const byCreator = (id: string) => apps.find((x) => x.creatorId === id)!;
    const [a, b, c] = creators;
    if (!a || !b || !c) throw new Error("fixtures");

    await api()
      .post(`/api/v1/business/jobs/${jobId}/applicants/${byCreator(a.id).id}`)
      .set(bearer(businessToken))
      .send({ action: "SHORTLIST" })
      .expect((r) => expect([200, 201]).toContain(r.status));
    await api()
      .post(`/api/v1/business/jobs/${jobId}/applicants/${byCreator(b.id).id}`)
      .set(bearer(businessToken))
      .send({ action: "HIRE" })
      .expect((r) => expect([200, 201]).toContain(r.status));
    await api()
      .post(`/api/v1/applications/${byCreator(c.id).id}/withdraw`)
      .set(bearer(c.token))
      .expect((r) => expect([200, 201]).toContain(r.status));

    const s = await stats();
    expect(s.applications).toBe(2);
    expect(s.shortlisted).toBe(1);
    expect(s.hired).toBe(1);

    const list = await api().get("/api/v1/business/jobs").set(bearer(businessToken)).expect(200);
    const row = list.body.data.find((j: { id: string }) => j.id === jobId);
    expect(row.stats).toEqual(s);
  });
});
