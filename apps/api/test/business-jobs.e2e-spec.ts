import { type NestExpressApplication } from "@nestjs/platform-express";
import request from "supertest";
import { PrismaService } from "../src/infra/prisma/prisma.service";
import { seed } from "../prisma/seed";
import { bearer, loginAs, testPhone } from "./utils/auth";
import { createTestApp } from "./utils/create-test-app";
import { uploadImage } from "./utils/media";

const future = (days: number) => new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();

/** T6: drafts/publish, edit rules, duplicate, cancel, applicant sorting, hire cap, reference files. */
describe("Business jobs (e2e)", () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;
  let token: string;
  const creatorTokens: string[] = [];
  let creatorIds: string[] = [];

  const api = () => request(app.getHttpServer());
  const base = "/api/v1/business/jobs";

  const jobBody = (over: Record<string, unknown> = {}) => ({
    title: "Diwali launch reels",
    description: "Three reels for our Diwali collection launch.",
    deliverables: ["INSTA_REEL"],
    budgetMinPaise: 5_000_00,
    budgetMaxPaise: 15_000_00,
    applyBy: future(7),
    deliverBy: future(21),
    ...over,
  });

  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
    await seed(prisma);
    token = (await loginAs(app, await testPhone(app), "BUSINESS")).accessToken;
    for (let i = 0; i < 3; i += 1) {
      const t = (await loginAs(app, await testPhone(app), "CREATOR")).accessToken;
      creatorTokens.push(t);
      const user = await prisma.user.create({
        data: { phone: `+917622222${String(i).padStart(3, "0")}`, roles: ["CREATOR"] },
      });
      void user;
    }
    // Make each creator profile publishable enough to apply: set ACTIVE directly.
    const tokensUsers = await prisma.user.findMany({
      orderBy: { createdAt: "desc" },
      take: 10,
      include: { creatorProfile: true },
    });
    void tokensUsers;
    creatorIds = [];
    for (const [i, t] of creatorTokens.entries()) {
      const me = await api().get("/api/v1/creators/me").set(bearer(t)).expect(200);
      const id = me.body.data.id as string;
      creatorIds.push(id);
      await prisma.creatorProfile.update({
        where: { id },
        data: {
          status: "ACTIVE",
          username: `bizjobs${i}`,
          displayName: `Applicant ${i}`,
          totalFollowers: (i + 1) * 10_000,
        },
      });
    }
  });

  afterAll(async () => {
    await app.close();
  });

  it("saves a draft, which cannot be applied to, then publishes it", async () => {
    const draft = await api()
      .post(base)
      .set(bearer(token))
      .send(jobBody({ saveAsDraft: true }))
      .expect(201);
    const jobId = draft.body.data.id as string;
    const row = await prisma.job.findUniqueOrThrow({ where: { id: jobId } });
    expect(row.status).toBe("DRAFT");

    await api()
      .post(`/api/v1/jobs/${jobId}/apply`)
      .set(bearer(creatorTokens[0]!))
      .send({ message: "Keen to work on this", quotePaise: 6_000_00 })
      .expect(422);

    const published = await api().post(`${base}/${jobId}/publish`).set(bearer(token)).expect(200);
    expect(published.body.data.status).toBe("OPEN");
    await api().post(`${base}/${jobId}/publish`).set(bearer(token)).expect(409);
  });

  it("rejects publishing/creating an open job with past dates", async () => {
    await api()
      .post(base)
      .set(bearer(token))
      .send(jobBody({ applyBy: new Date(Date.now() - 1000).toISOString() }))
      .expect(422);
  });

  it("attaches reference files and serves them on the detail", async () => {
    const mediaId = await uploadImage(app, token, "SAMPLE");
    const created = await api()
      .post(base)
      .set(bearer(token))
      .send(jobBody({ referenceMediaIds: [mediaId] }))
      .expect(201);
    const detail = await api()
      .get(`${base}/${created.body.data.id}`)
      .set(bearer(token))
      .expect(200);
    expect(detail.body.data.referenceFiles).toHaveLength(1);
    expect(detail.body.data.referenceFiles[0]).toMatchObject({ id: mediaId });
  });

  describe("edit / duplicate / cancel / hire cap", () => {
    let jobId: string;

    beforeAll(async () => {
      const created = await api()
        .post(base)
        .set(bearer(token))
        .send(jobBody({ title: "Editable job", creatorsNeeded: 1 }))
        .expect(201);
      jobId = created.body.data.id;
      for (const [i, t] of creatorTokens.entries()) {
        await api()
          .post(`/api/v1/jobs/${jobId}/apply`)
          .set(bearer(t))
          .send({ message: `Application ${i}`, quotePaise: (i + 1) * 2_000_00 })
          .expect(200);
      }
    });

    it("sorts applicants by quote and followers", async () => {
      const low = await api()
        .get(`${base}/${jobId}/applicants?sort=quote_low`)
        .set(bearer(token))
        .expect(200);
      const quotes = low.body.data.map((a: { quotePaise: number }) => a.quotePaise);
      expect(quotes).toEqual([...quotes].sort((a, b) => a - b));

      const followers = await api()
        .get(`${base}/${jobId}/applicants?sort=followers`)
        .set(bearer(token))
        .expect(200);
      const f = followers.body.data.map(
        (a: { creator: { totalFollowers: number } }) => a.creator.totalFollowers,
      );
      expect(f).toEqual([...f].sort((a, b) => b - a));
      expect(followers.body.data[0].creator.rating).toBeNull();
    });

    it("edits while nobody is hired, with merged validation", async () => {
      const res = await api()
        .patch(`${base}/${jobId}`)
        .set(bearer(token))
        .send({ title: "Edited title", budgetMaxPaise: 20_000_00 })
        .expect(200);
      expect(res.body.data.title).toBe("Edited title");
      await api()
        .patch(`${base}/${jobId}`)
        .set(bearer(token))
        .send({ budgetMinPaise: 25_000_00 })
        .expect(422);
    });

    it("duplicates into a draft copy", async () => {
      const copy = await api().post(`${base}/${jobId}/duplicate`).set(bearer(token)).expect(201);
      expect(copy.body.data.title).toBe("Copy of Edited title");
      expect(copy.body.data.status).toBe("DRAFT");
    });

    it("hiring stops at creatorsNeeded, then blocks edit and cancel", async () => {
      const applicants = await api()
        .get(`${base}/${jobId}/applicants`)
        .set(bearer(token))
        .expect(200);
      const [first, second] = applicants.body.data as { applicationId: string }[];
      await api()
        .post(`${base}/${jobId}/applicants/${first!.applicationId}`)
        .set(bearer(token))
        .send({ action: "HIRE" })
        .expect(200);
      const over = await api()
        .post(`${base}/${jobId}/applicants/${second!.applicationId}`)
        .set(bearer(token))
        .send({ action: "HIRE" })
        .expect(409);
      expect(over.body.error.code).toBe("JOB_NOT_OPEN");

      await api().patch(`${base}/${jobId}`).set(bearer(token)).send({ title: "Nope" }).expect(409);
      await api().post(`${base}/${jobId}/cancel`).set(bearer(token)).expect(409);
    });

    it("cancels a job with no hires", async () => {
      const created = await api().post(base).set(bearer(token)).send(jobBody()).expect(201);
      await api().post(`${base}/${created.body.data.id}/cancel`).set(bearer(token)).expect(200);
      const row = await prisma.job.findUniqueOrThrow({ where: { id: created.body.data.id } });
      expect(row.status).toBe("CANCELLED");
    });
  });

  it("lists by tab, counts each tab, and returns the ids the edit wizard needs", async () => {
    const category = await prisma.category.findFirstOrThrow();
    const created = await api()
      .post(base)
      .set(bearer(token))
      .send(jobBody({ title: "Tab probe", categoryIds: [category.id], saveAsDraft: true }))
      .expect(201);
    const id = created.body.data.id as string;

    const detail = await api().get(`${base}/${id}`).set(bearer(token)).expect(200);
    expect(detail.body.data).toMatchObject({ categoryIds: [category.id], creatorTypeIds: [] });

    const counts = await api().get(`${base}/counts`).set(bearer(token)).expect(200);
    const all = await api().get(`${base}?limit=50`).set(bearer(token)).expect(200);
    const statuses = (all.body.data as { status: string }[]).map((j) => j.status);
    const n = (...s: string[]) => statuses.filter((x) => s.includes(x)).length;
    expect(counts.body.data).toEqual({
      open: n("OPEN", "IN_PROGRESS"),
      draft: n("DRAFT"),
      closed: n("CLOSED", "COMPLETED", "CANCELLED"),
    });
    expect(counts.body.data.draft).toBeGreaterThanOrEqual(1);

    const drafts = await api().get(`${base}?tab=draft&limit=50`).set(bearer(token)).expect(200);
    expect(drafts.body.data.length).toBe(counts.body.data.draft);
    expect(drafts.body.data.every((j: { status: string }) => j.status === "DRAFT")).toBe(true);
    const closed = await api().get(`${base}?tab=closed&limit=50`).set(bearer(token)).expect(200);
    expect(
      closed.body.data.every((j: { status: string }) =>
        ["CLOSED", "COMPLETED", "CANCELLED"].includes(j.status),
      ),
    ).toBe(true);
    await api().get(`${base}?tab=archived`).set(bearer(token)).expect(422);
  });
});
