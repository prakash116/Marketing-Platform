import { type NestExpressApplication } from "@nestjs/platform-express";
import request from "supertest";
import { PrismaService } from "../src/infra/prisma/prisma.service";
import { seed } from "../prisma/seed";
import { bearer, loginAs, testPhone } from "./utils/auth";
import { createTestApp } from "./utils/create-test-app";

const future = (days: number) => new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();
const UNKNOWN_CREATOR = "clxunknowncreator0000000";

/** T21: POST /business/jobs/:id/invites/bulk - shortlist bulk invite. */
describe("Bulk invite (e2e)", () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;
  let token: string;
  let otherToken: string;
  const creatorTokens: string[] = [];
  const creatorIds: string[] = [];
  let jobId: string;

  const api = () => request(app.getHttpServer());

  async function postJob(t: string, saveAsDraft = false): Promise<string> {
    const res = await api()
      .post("/api/v1/business/jobs")
      .set(bearer(t))
      .send({
        title: "Bulk invite probe",
        description: "A job created to check bulk invites from a shortlist.",
        deliverables: ["INSTA_POST"],
        budgetMinPaise: 5_000_00,
        budgetMaxPaise: 9_000_00,
        creatorsNeeded: 3,
        applyBy: future(5),
        deliverBy: future(15),
        saveAsDraft,
      })
      .expect(201);
    return res.body.data.id as string;
  }

  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
    await seed(prisma);
    token = (await loginAs(app, await testPhone(app), "BUSINESS")).accessToken;
    otherToken = (await loginAs(app, await testPhone(app), "BUSINESS")).accessToken;
    for (let i = 0; i < 3; i++) {
      const t = (await loginAs(app, await testPhone(app), "CREATOR")).accessToken;
      const me = await api().get("/api/v1/creators/me").set(bearer(t)).expect(200);
      await prisma.creatorProfile.update({
        where: { id: me.body.data.id },
        data: {
          status: "ACTIVE",
          username: `bulkinv${i}${Date.now() % 100000}`,
          displayName: `Bulk ${i}`,
        },
      });
      creatorTokens.push(t);
      creatorIds.push(me.body.data.id as string);
    }
    jobId = await postJob(token);
  });

  afterAll(async () => {
    await prisma.job.updateMany({ where: { id: jobId }, data: { status: "CLOSED" } });
    await app.close();
  });

  it("invites new creators and reports applied, pending and unknown ones", async () => {
    const [fresh, applicant, invitee] = creatorIds as [string, string, string];
    await api()
      .post(`/api/v1/jobs/${jobId}/apply`)
      .set(bearer(creatorTokens[1]!))
      .send({ message: "Happy to do this", quotePaise: 6_000_00 })
      .expect(200);
    await api()
      .post(`/api/v1/business/jobs/${jobId}/invites`)
      .set(bearer(token))
      .send({ creatorId: invitee })
      .expect(200);
    // The single invite notifies asynchronously; wait for it so the baseline is stable.
    const countInviteeNotifications = () =>
      prisma.notification.count({ where: { user: { creatorProfile: { id: invitee } } } });
    let before = await countInviteeNotifications();
    for (let i = 0; i < 50 && before === 0; i++) {
      await new Promise((resolve) => setTimeout(resolve, 100));
      before = await countInviteeNotifications();
    }
    expect(before).toBeGreaterThan(0);

    const res = await api()
      .post(`/api/v1/business/jobs/${jobId}/invites/bulk`)
      .set(bearer(token))
      .send({
        creatorIds: [fresh, applicant, invitee, UNKNOWN_CREATOR, fresh],
        message: "Loved your reels",
      })
      .expect(200);
    expect(res.body.data).toEqual({
      invited: [fresh],
      alreadyApplied: [applicant],
      alreadyInvited: [invitee],
      notFound: [UNKNOWN_CREATOR],
    });

    const invite = await prisma.jobInvite.findUniqueOrThrow({
      where: { jobId_creatorId: { jobId, creatorId: fresh } },
    });
    expect(invite).toMatchObject({ status: "PENDING", message: "Loved your reels" });
    // The already-invited creator is not notified a second time.
    expect(await countInviteeNotifications()).toBe(before);
    // The invite opens the chat between the pair.
    const conversation = await prisma.conversation.findFirst({ where: { creatorId: fresh } });
    expect(conversation).not.toBeNull();
  });

  it("only works on my own open jobs", async () => {
    await api()
      .post(`/api/v1/business/jobs/${jobId}/invites/bulk`)
      .set(bearer(otherToken))
      .send({ creatorIds: [creatorIds[0]] })
      .expect(404);

    const draftId = await postJob(token, true);
    await api()
      .post(`/api/v1/business/jobs/${draftId}/invites/bulk`)
      .set(bearer(token))
      .send({ creatorIds: [creatorIds[0]] })
      .expect(409);
  });

  it("validates the id list", async () => {
    const url = `/api/v1/business/jobs/${jobId}/invites/bulk`;
    await api().post(url).set(bearer(token)).send({ creatorIds: [] }).expect(422);
    await api()
      .post(url)
      .set(bearer(token))
      .send({ creatorIds: ["nope"] })
      .expect(422);
    const tooMany = Array.from({ length: 101 }, (_, i) => `clxbulk${String(i).padStart(17, "0")}`);
    await api().post(url).set(bearer(token)).send({ creatorIds: tooMany }).expect(422);
  });
});
