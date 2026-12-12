import { type NestExpressApplication } from "@nestjs/platform-express";
import request from "supertest";
import { PrismaService } from "../src/infra/prisma/prisma.service";
import { seed } from "../prisma/seed";
import { AdminPaymentsService } from "../src/modules/payments/admin-payments.service";
import { bearer, loginAs, testPhone } from "./utils/auth";
import { createTestApp } from "./utils/create-test-app";

const future = (days: number) => new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();

/** T9: payment summary with GST split, UTR uniqueness, reject/resubmit, invoices + PDF. */
describe("Business payments (e2e)", () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;
  let adminPayments: AdminPaymentsService;
  let businessToken: string;
  let creatorToken: string;
  let creatorId: string;
  let businessId: string;
  let adminId: string;
  let contractId: string;

  const api = () => request(app.getHttpServer());

  async function makeContractViaOffer(): Promise<string> {
    const offer = await api()
      .post("/api/v1/offers")
      .set(bearer(businessToken))
      .send({
        creatorId,
        title: "Launch reel",
        brief: "One launch reel for our new outlet.",
        deliverables: ["INSTA_REEL"],
        amountPaise: 10_000_00,
        deliverBy: future(14),
      })
      .expect(201);
    const accepted = await api()
      .post(`/api/v1/offers/${offer.body.data.id}/accept`)
      .set(bearer(creatorToken))
      .expect(200);
    return accepted.body.data.contractId as string;
  }

  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
    adminPayments = app.get(AdminPaymentsService);
    await seed(prisma);
    businessToken = (await loginAs(app, await testPhone(app), "BUSINESS")).accessToken;
    creatorToken = (await loginAs(app, await testPhone(app), "CREATOR")).accessToken;
    const me = await api().get("/api/v1/creators/me").set(bearer(creatorToken)).expect(200);
    creatorId = me.body.data.id;
    await prisma.creatorProfile.update({
      where: { id: creatorId },
      data: { status: "ACTIVE", username: "payme", displayName: "Pay Me" },
    });
    const biz = await api().get("/api/v1/businesses/me").set(bearer(businessToken)).expect(200);
    businessId = biz.body.data.id;
    // ADMIN cannot be self-assigned via the API; the dev admin script runs the same services.
    // Any user id satisfies the verifiedBy FK for these service-level calls.
    const reviewer = await loginAs(app, await testPhone(app), "CREATOR");
    adminId = reviewer.userId;
    contractId = await makeContractViaOffer();
  });

  afterAll(async () => {
    await app.close();
  });

  it("payment summary carries the breakdown, UPI link, QR data and an IGST split by default", async () => {
    const res = await api()
      .get(`/api/v1/contracts/${contractId}/payment-summary`)
      .set(bearer(businessToken))
      .expect(200);
    const page = res.body.data;
    expect(page.breakdown.amountPaise).toBe(10_000_00);
    expect(page.breakdown.totalPaise).toBe(
      page.breakdown.amountPaise + page.breakdown.platformFeePaise + page.breakdown.gstPaise,
    );
    expect(page.qrData).toBe(page.upiLink);
    expect(page.jobTitle).toBe("Launch reel");
    expect(page.contractStatus).toBe("AWAITING_PAYMENT");
    expect(page.latestPayment).toBeNull();
    expect(page.invoice).toBeNull();
    expect(typeof page.creatorName).toBe("string");
    // The seeded business has no state, so GST falls back to inter-state IGST.
    expect(page.gstSplit.mode).toBe("INTER");
    expect(page.gstSplit.igstPaise).toBe(page.breakdown.gstPaise);
    expect(page.gstSplit.cgstPaise + page.gstSplit.sgstPaise).toBe(0);
  });

  it("splits CGST/SGST exactly when the business is in the company's state", async () => {
    await prisma.businessProfile.update({
      where: { id: businessId },
      data: { state: "Karnataka" },
    });
    const res = await api()
      .get(`/api/v1/contracts/${contractId}/payment-summary`)
      .set(bearer(businessToken))
      .expect(200);
    const { gstSplit, breakdown } = res.body.data;
    expect(gstSplit.mode).toBe("INTRA");
    expect(gstSplit.igstPaise).toBe(0);
    expect(gstSplit.cgstPaise + gstSplit.sgstPaise).toBe(breakdown.gstPaise);
    expect(Math.abs(gstSplit.cgstPaise - gstSplit.sgstPaise)).toBeLessThanOrEqual(1);
  });

  it("accepts a UTR once and refuses the same UTR on another contract with 409", async () => {
    await api()
      .post(`/api/v1/contracts/${contractId}/payments`)
      .set(bearer(businessToken))
      .send({ utr: "UTR0000000001" })
      .expect(200);

    const second = await makeContractViaOffer();
    const dupe = await api()
      .post(`/api/v1/contracts/${second}/payments`)
      .set(bearer(businessToken))
      .send({ utr: "UTR0000000001" })
      .expect(409);
    expect(dupe.body.error.code).toBe("PAYMENT_ALREADY_SUBMITTED");
  });

  it("stores the rejection reason, notifies the business and allows a resubmit", async () => {
    const payment = await prisma.payment.findFirstOrThrow({ where: { contractId } });
    await adminPayments.rejectPayment(adminId, payment.id, {
      reason: "UTR does not match any received payment",
    });

    const list = await api()
      .get("/api/v1/businesses/me/payments?status=REJECTED")
      .set(bearer(businessToken))
      .expect(200);
    const rejected = list.body.data.find((p: { id: string }) => p.id === payment.id);
    expect(rejected.rejectionReason).toContain("does not match");
    expect(rejected.canResubmit).toBe(true);
    expect(rejected.invoiceId).toBeNull();

    const summary = await api()
      .get(`/api/v1/contracts/${contractId}/payment-summary`)
      .set(bearer(businessToken))
      .expect(200);
    expect(summary.body.data.contractStatus).toBe("AWAITING_PAYMENT");
    expect(summary.body.data.latestPayment).toMatchObject({
      id: payment.id,
      status: "REJECTED",
      rejectionReason: "UTR does not match any received payment",
    });

    const notifications = await api()
      .get("/api/v1/notifications")
      .set(bearer(businessToken))
      .expect(200);
    expect(
      notifications.body.data.some((n: { type: string }) => n.type === "PAYMENT_REJECTED"),
    ).toBe(true);

    await api()
      .post(`/api/v1/contracts/${contractId}/payments`)
      .set(bearer(businessToken))
      .send({ utr: "UTR0000000002" })
      .expect(200);
  });

  it("verification writes a GST-split invoice; the business can list it and fetch a PDF url", async () => {
    const payment = await prisma.payment.findFirstOrThrow({
      where: { contractId, status: "SUBMITTED" },
    });
    await adminPayments.verifyPayment(adminId, payment.id);

    const contract = await prisma.contract.findUniqueOrThrow({ where: { id: contractId } });
    expect(contract.status).toBe("ACTIVE");

    const invoices = await api()
      .get("/api/v1/businesses/me/invoices")
      .set(bearer(businessToken))
      .expect(200);
    expect(invoices.body.data.length).toBeGreaterThan(0);
    const invoice = invoices.body.data[0];
    expect(invoice.title).toBe("Launch reel");
    expect(invoice.totalPaise).toBe(payment.totalPaise);

    const row = await prisma.invoice.findUniqueOrThrow({ where: { id: invoice.id } });
    const labels = (row.lines as { label: string }[]).map((l) => l.label);
    // Business state was set to Karnataka above, so the invoice must carry CGST + SGST.
    expect(labels).toEqual(expect.arrayContaining(["CGST", "SGST"]));
    expect(labels).not.toContain("IGST");

    const pdf = await api()
      .get(`/api/v1/invoices/${invoice.id}/pdf`)
      .set(bearer(businessToken))
      .expect(200);
    expect(pdf.body.data.url).toContain("invoices/");

    const summary = await api()
      .get(`/api/v1/contracts/${contractId}/payment-summary`)
      .set(bearer(businessToken))
      .expect(200);
    expect(summary.body.data.latestPayment.status).toBe("VERIFIED");
    expect(summary.body.data.invoice).toEqual({ id: invoice.id, number: invoice.number });
    const verified = await api()
      .get("/api/v1/businesses/me/payments?status=VERIFIED")
      .set(bearer(businessToken))
      .expect(200);
    expect(verified.body.data[0].invoiceId).toBe(invoice.id);

    const notifications = await api()
      .get("/api/v1/notifications")
      .set(bearer(businessToken))
      .expect(200);
    expect(
      notifications.body.data.some((n: { type: string }) => n.type === "PAYMENT_VERIFIED"),
    ).toBe(true);
  });

  it("another business cannot read my payments, invoices or summary", async () => {
    const otherToken = (await loginAs(app, await testPhone(app), "BUSINESS")).accessToken;
    await api()
      .get(`/api/v1/contracts/${contractId}/payment-summary`)
      .set(bearer(otherToken))
      .expect(404);
    const payments = await api()
      .get("/api/v1/businesses/me/payments")
      .set(bearer(otherToken))
      .expect(200);
    expect(payments.body.data).toHaveLength(0);
    const invoice = await prisma.invoice.findFirstOrThrow({ where: { contractId } });
    await api().get(`/api/v1/invoices/${invoice.id}/pdf`).set(bearer(otherToken)).expect(404);
  });
});
