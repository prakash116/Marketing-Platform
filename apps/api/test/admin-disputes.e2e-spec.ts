import { type NestExpressApplication } from "@nestjs/platform-express";
import request from "supertest";
import { PrismaService } from "../src/infra/prisma/prisma.service";
import { seed } from "../prisma/seed";
import { AdminDisputesService } from "../src/modules/jobs/admin-disputes.service";
import { AdminPaymentsService } from "../src/modules/payments/admin-payments.service";
import { bearer, loginAs, testPhone } from "./utils/auth";
import { createTestApp } from "./utils/create-test-app";

const future = (days: number) => new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();

/**
 * Dispute resolution + refunds: a business raises a dispute on a paid contract; an admin
 * resolves it one of three ways (resume / release / refund) and both sides see the outcome.
 * The admin role cannot be self-assigned over the API, so the admin service is called directly,
 * exactly as business-payments.e2e-spec does for verification.
 */
describe("Admin disputes (e2e)", () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;
  let admin: AdminDisputesService;
  let adminPayments: AdminPaymentsService;
  let businessToken: string;
  let creatorToken: string;
  let creatorId: string;
  let adminId: string;
  let utrSeq = 0;

  const api = () => request(app.getHttpServer());

  /** Offer → accept → pay → verify: an ACTIVE contract with a VERIFIED payment. */
  async function paidContract(): Promise<{ contractId: string; totalPaise: number }> {
    const offer = await api()
      .post("/api/v1/offers")
      .set(bearer(businessToken))
      .send({
        creatorId,
        title: "Festive reel",
        brief: "One festive reel for the store front.",
        deliverables: ["INSTA_REEL"],
        amountPaise: 5_000_00,
        deliverBy: future(14),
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
      .send({ utr: `DISPUTEUTR${String(++utrSeq).padStart(4, "0")}` })
      .expect(200);
    const payment = await prisma.payment.findFirstOrThrow({ where: { contractId } });
    await adminPayments.verifyPayment(adminId, payment.id);
    return { contractId, totalPaise: payment.totalPaise };
  }

  async function raise(contractId: string, reason: string): Promise<string> {
    await api()
      .post(`/api/v1/contracts/${contractId}/dispute`)
      .set(bearer(businessToken))
      .send({ reason })
      .expect(200);
    const dispute = await prisma.contractDispute.findFirstOrThrow({ where: { contractId } });
    return dispute.id;
  }

  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
    admin = app.get(AdminDisputesService);
    adminPayments = app.get(AdminPaymentsService);
    await seed(prisma);
    businessToken = (await loginAs(app, await testPhone(app), "BUSINESS")).accessToken;
    creatorToken = (await loginAs(app, await testPhone(app), "CREATOR")).accessToken;
    const me = await api().get("/api/v1/creators/me").set(bearer(creatorToken)).expect(200);
    creatorId = me.body.data.id;
    await prisma.creatorProfile.update({
      where: { id: creatorId },
      data: { status: "ACTIVE", username: "disputeme", displayName: "Dispute Me" },
    });
    adminId = (await loginAs(app, await testPhone(app), "CREATOR")).userId;
  });

  afterAll(async () => {
    await app.close();
  });

  it("lists an open dispute with what was paid and the status it was raised from", async () => {
    const { contractId, totalPaise } = await paidContract();
    const disputeId = await raise(contractId, "No response from the creator for ten days.");

    const page = await admin.open({ limit: 20 });
    const item = page.items.find((d) => d.id === disputeId);
    expect(item).toMatchObject({
      contractId,
      title: "Festive reel",
      raisedBy: "BUSINESS",
      agreedPaise: 5_000_00,
      paidPaise: totalPaise,
      statusBefore: "ACTIVE",
      deliveries: 0,
      evidence: [],
    });

    // RESUME: back to ACTIVE, dispute closed with the note, both sides notified.
    await admin.resolve(adminId, disputeId, {
      resolution: "RESUME",
      note: "Creator replied with a new delivery date; work continues.",
    });
    const contract = await prisma.contract.findUniqueOrThrow({ where: { id: contractId } });
    expect(contract.status).toBe("ACTIVE");
    const view = await api()
      .get(`/api/v1/contracts/${contractId}`)
      .set(bearer(businessToken))
      .expect(200);
    expect(view.body.data.dispute).toMatchObject({
      status: "RESOLVED",
      resolution: "RESUME",
      resolutionNote: "Creator replied with a new delivery date; work continues.",
    });
    expect(typeof view.body.data.dispute.resolvedAt).toBe("string");
    expect((await admin.open({ limit: 20 })).items.some((d) => d.id === disputeId)).toBe(false);

    for (const token of [businessToken, creatorToken]) {
      const notifications = await api().get("/api/v1/notifications").set(bearer(token)).expect(200);
      expect(
        notifications.body.data.some(
          (n: { type: string; title: string }) =>
            n.type === "DISPUTE_UPDATE" && n.title.includes("work continues"),
        ),
      ).toBe(true);
    }

    // A resolved dispute cannot be resolved again.
    await expect(
      admin.resolve(adminId, disputeId, { resolution: "RESUME", note: "Trying again anyway." }),
    ).rejects.toMatchObject({ response: expect.objectContaining({ code: "DISPUTE_NOT_OPEN" }) });
  });

  it("RELEASE approves the delivered work so it shows up in payouts due", async () => {
    const { contractId } = await paidContract();
    await api()
      .post(`/api/v1/contracts/${contractId}/deliveries`)
      .set(bearer(creatorToken))
      .send({ links: ["https://instagram.com/reel/festive"], note: "Final cut" })
      .expect(201);
    const disputeId = await raise(contractId, "The business says the reel is off-brief.");
    const listed = (await admin.open({ limit: 20 })).items.find((d) => d.id === disputeId);
    expect(listed?.statusBefore).toBe("DELIVERED");
    expect(listed?.deliveries).toBe(1);

    await admin.resolve(adminId, disputeId, {
      resolution: "RELEASE",
      note: "The delivery follows the written brief; released for payout.",
    });
    const contract = await prisma.contract.findUniqueOrThrow({ where: { id: contractId } });
    expect(contract.status).toBe("APPROVED");
    const delivery = await prisma.delivery.findFirstOrThrow({ where: { contractId } });
    expect(delivery.status).toBe("APPROVED");
    const due = await adminPayments.payoutsDue({ limit: 50 });
    expect(due.items.some((p) => p.contractId === contractId)).toBe(true);
  });

  it("REFUND marks the verified payment refunded with the UTR and closes the contract", async () => {
    const { contractId, totalPaise } = await paidContract();
    const disputeId = await raise(contractId, "Nothing was delivered by the deadline.");

    await admin.resolve(adminId, disputeId, {
      resolution: "REFUND",
      note: "No delivery was made; the full payment is returned.",
      refundUtr: "REFUNDUTR0001",
    });
    const contract = await prisma.contract.findUniqueOrThrow({ where: { id: contractId } });
    expect(contract.status).toBe("REFUNDED");
    const payment = await prisma.payment.findFirstOrThrow({ where: { contractId } });
    expect(payment.status).toBe("REFUNDED");
    expect(payment.refundUtr).toBe("REFUNDUTR0001");
    expect(payment.refundedById).toBe(adminId);
    expect(payment.refundedAt).not.toBeNull();

    // The business sees the refund in its payments list, under the REFUNDED filter.
    const list = await api()
      .get("/api/v1/businesses/me/payments?status=REFUNDED")
      .set(bearer(businessToken))
      .expect(200);
    const row = list.body.data.find((p: { contractId: string }) => p.contractId === contractId);
    expect(row).toMatchObject({
      status: "REFUNDED",
      refund: { utr: "REFUNDUTR0001", amountPaise: totalPaise },
      canResubmit: false,
    });
    const summary = await api()
      .get(`/api/v1/contracts/${contractId}/payment-summary`)
      .set(bearer(businessToken))
      .expect(200);
    expect(summary.body.data.contractStatus).toBe("REFUNDED");
    expect(summary.body.data.latestPayment.status).toBe("REFUNDED");

    // The contract is terminal: nothing further can happen to it.
    await api()
      .post(`/api/v1/contracts/${contractId}/dispute`)
      .set(bearer(businessToken))
      .send({ reason: "Trying to reopen a refunded contract." })
      .expect(422);
    await api()
      .post(`/api/v1/contracts/${contractId}/deliveries`)
      .set(bearer(creatorToken))
      .send({ links: ["https://instagram.com/reel/late"] })
      .expect(422);
  });

  it("refuses a REFUND when the contract has no verified payment", async () => {
    // A dispute raised while the contract is ACTIVE always has one; simulate a data fix-up
    // that removed it, so the guard (not the state machine) is what refuses.
    const { contractId } = await paidContract();
    const disputeId = await raise(contractId, "Edge case: payment row gone.");
    await prisma.payment.updateMany({ where: { contractId }, data: { status: "REJECTED" } });
    await expect(
      admin.resolve(adminId, disputeId, {
        resolution: "REFUND",
        note: "Should not be possible without a payment.",
        refundUtr: "REFUNDUTR0002",
      }),
    ).rejects.toMatchObject({ response: expect.objectContaining({ code: "REFUND_NO_PAYMENT" }) });
    const contract = await prisma.contract.findUniqueOrThrow({ where: { id: contractId } });
    expect(contract.status).toBe("DISPUTED");
  });
});
