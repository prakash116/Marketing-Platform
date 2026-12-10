import { type NestExpressApplication } from "@nestjs/platform-express";
import request from "supertest";
import { PrismaService } from "../src/infra/prisma/prisma.service";
import { seed } from "../prisma/seed";
import { AdminPaymentsService } from "../src/modules/payments/admin-payments.service";
import { bearer, loginAs, testPhone } from "./utils/auth";
import { createTestApp } from "./utils/create-test-app";

const future = (days: number) => new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();

/** T12: spend report grouped by month/creator/job + CSV export. */
describe("Spend report (e2e)", () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;
  let businessToken: string;
  let creatorToken: string;
  let creatorId: string;
  let totals: number[] = [];

  const api = () => request(app.getHttpServer());

  async function paidContract(title: string, amountPaise: number, utr: string): Promise<void> {
    const offer = await api()
      .post("/api/v1/offers")
      .set(bearer(businessToken))
      .send({
        creatorId,
        title,
        brief: "Spend report test contract brief.",
        deliverables: ["INSTA_POST"],
        amountPaise,
        deliverBy: future(10),
      })
      .expect(201);
    const accepted = await api()
      .post(`/api/v1/offers/${offer.body.data.id}/accept`)
      .set(bearer(creatorToken))
      .expect(200);
    const contractId = accepted.body.data.contractId as string;
    await api()
      .post(`/api/v1/contracts/${contractId}/payments`)
      .set(bearer(businessToken))
      .send({ utr })
      .expect(200);
    const payment = await prisma.payment.findFirstOrThrow({ where: { contractId } });
    const admin = await prisma.user.findFirstOrThrow({
      where: { creatorProfile: { id: creatorId } },
    });
    await app.get(AdminPaymentsService).verifyPayment(admin.id, payment.id);
    totals.push(payment.totalPaise);
  }

  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
    await seed(prisma);
    totals = [];
    businessToken = (await loginAs(app, await testPhone(app), "BUSINESS")).accessToken;
    creatorToken = (await loginAs(app, await testPhone(app), "CREATOR")).accessToken;
    const me = await api().get("/api/v1/creators/me").set(bearer(creatorToken)).expect(200);
    creatorId = me.body.data.id;
    await prisma.creatorProfile.update({
      where: { id: creatorId },
      data: { status: "ACTIVE", username: "spendme", displayName: "Spend Me" },
    });
    await paidContract("Reel A", 5_000_00, "SPENDUTR0001");
    await paidContract("Reel B", 3_000_00, "SPENDUTR0002");
  });

  afterAll(async () => {
    await app.close();
  });

  it("groups by month by default with exact paise totals", async () => {
    const res = await api()
      .get("/api/v1/businesses/me/reports/spend")
      .set(bearer(businessToken))
      .expect(200);
    const report = res.body.data;
    expect(report.groupBy).toBe("month");
    expect(report.rows).toHaveLength(1);
    expect(report.totalPaise).toBe(totals[0]! + totals[1]!);
    expect(report.rows[0].payments).toBe(2);
  });

  it("groups by job and by creator", async () => {
    const byJob = await api()
      .get("/api/v1/businesses/me/reports/spend?groupBy=job")
      .set(bearer(businessToken))
      .expect(200);
    expect(byJob.body.data.rows).toHaveLength(2);
    const labels = byJob.body.data.rows.map((r: { label: string }) => r.label);
    expect(labels).toEqual(expect.arrayContaining(["Reel A", "Reel B"]));

    const byCreator = await api()
      .get("/api/v1/businesses/me/reports/spend?groupBy=creator")
      .set(bearer(businessToken))
      .expect(200);
    expect(byCreator.body.data.rows).toHaveLength(1);
    expect(byCreator.body.data.rows[0].label).toBe("Spend Me");
    expect(byCreator.body.data.rows[0].spendPaise).toBe(totals[0]! + totals[1]!);
  });

  it("respects the from/to window", async () => {
    const res = await api()
      .get("/api/v1/businesses/me/reports/spend?from=2030-01-01&to=2030-12-31")
      .set(bearer(businessToken))
      .expect(200);
    expect(res.body.data.rows).toHaveLength(0);
    expect(res.body.data.totalPaise).toBe(0);

    await api()
      .get("/api/v1/businesses/me/reports/spend?from=2030-01-01&to=2020-01-01")
      .set(bearer(businessToken))
      .expect(422);
  });

  it("exports CSV with a total line", async () => {
    const res = await api()
      .get("/api/v1/businesses/me/reports/spend.csv?groupBy=job")
      .set(bearer(businessToken))
      .expect(200);
    expect(res.headers["content-type"]).toContain("text/csv");
    expect(res.headers["content-disposition"]).toContain("spend-report.csv");
    const lines = res.text.split("\n");
    expect(lines[0]).toBe("Job,Payments,Spend (INR)");
    expect(lines).toHaveLength(4); // header + 2 jobs + total
    expect(lines[3]).toContain("Total,2,");
  });

  it("another business sees an empty report", async () => {
    const otherToken = (await loginAs(app, await testPhone(app), "BUSINESS")).accessToken;
    const res = await api()
      .get("/api/v1/businesses/me/reports/spend")
      .set(bearer(otherToken))
      .expect(200);
    expect(res.body.data.totalPaise).toBe(0);
  });
});
