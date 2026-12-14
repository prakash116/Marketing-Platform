import {
  computePayoutBreakdown,
  ContractStatus,
  type CursorMeta,
  type CursorQuery,
  ErrorCode,
  NotificationType,
  type PaymentView,
  type PayoutDueItem,
  type PayoutTransactionView,
  type RecordPayoutInput,
  type RejectPaymentInput,
  splitGst,
} from "@aurevia/shared";
import { HttpStatus, Injectable } from "@nestjs/common";
import { type Prisma } from "@prisma/client";
import { AppException } from "../../common/exceptions/app.exception";
import { CacheKeys } from "../../common/cache-keys";
import { ConfigService } from "../../config/config.service";
import { Paginated, paginateCursor, toPrismaCursor } from "../../common/utils/pagination";
import { PrismaService } from "../../infra/prisma/prisma.service";
import { RedisService } from "../../infra/redis/redis.service";
import { SettingsService } from "../../infra/settings/settings.service";
import { AuditService } from "../audit/audit.service";
import { JobsService } from "../jobs/jobs.service";
import { assertTransition } from "../jobs/contract-state";
import { NotificationsService } from "../notifications/notifications.service";

const paymentNotFound = () =>
  new AppException(HttpStatus.NOT_FOUND, ErrorCode.PROFILE_NOT_FOUND, "Payment not found");
const contractNotFound = () =>
  new AppException(HttpStatus.NOT_FOUND, ErrorCode.PROFILE_NOT_FOUND, "Contract not found");

@Injectable()
export class AdminPaymentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly settings: SettingsService,
    private readonly jobs: JobsService,
    private readonly notifications: NotificationsService,
    private readonly audit: AuditService,
    private readonly config: ConfigService,
    private readonly redis: RedisService,
  ) {}

  // ------------------------------------------------------------------ payments to verify

  async pendingPayments(query: CursorQuery): Promise<Paginated<PaymentView, CursorMeta>> {
    const rows = await this.prisma.payment.findMany({
      where: { status: "SUBMITTED" },
      orderBy: { createdAt: "asc" },
      ...toPrismaCursor(query),
    });
    return paginateCursor(
      rows.map((p) => this.toPaymentView(p)),
      query,
    );
  }

  async verifyPayment(adminId: string, paymentId: string): Promise<void> {
    const payment = await this.prisma.payment.findUnique({
      where: { id: paymentId },
      include: {
        contract: {
          include: {
            job: true,
            offer: { select: { title: true } },
            business: { include: { city: { select: { state: true } } } },
          },
        },
      },
    });
    if (!payment) throw paymentNotFound();
    if (payment.status !== "SUBMITTED") {
      throw new AppException(
        HttpStatus.UNPROCESSABLE_ENTITY,
        ErrorCode.PAYMENT_NOT_PENDING,
        "This payment has already been reviewed",
      );
    }
    assertTransition(payment.contract.status, ContractStatus.ACTIVE);

    const invoiceNumber = await this.nextInvoiceNumber();
    const contractTitle =
      payment.contract.job?.title ?? payment.contract.offer?.title ?? "Direct offer";
    const businessState = payment.contract.business.state ?? payment.contract.business.city?.state;
    const gst = splitGst(payment.gstPaise, businessState, this.config.get("COMPANY_STATE"));
    const gstLines =
      gst.mode === "INTRA"
        ? [
            { label: "CGST", amountPaise: gst.cgstPaise },
            { label: "SGST", amountPaise: gst.sgstPaise },
          ]
        : [{ label: "IGST", amountPaise: gst.igstPaise }];
    await this.prisma.$transaction([
      this.prisma.payment.update({
        where: { id: paymentId },
        data: { status: "VERIFIED", verifiedById: adminId },
      }),
      this.prisma.contract.update({
        where: { id: payment.contractId },
        data: { status: ContractStatus.ACTIVE },
      }),
      this.prisma.invoice.create({
        data: {
          number: invoiceNumber,
          contractId: payment.contractId,
          businessId: payment.payerBusinessId,
          lines: [
            { label: contractTitle, amountPaise: payment.amountPaise },
            { label: "Platform fee", amountPaise: payment.platformFeePaise },
            ...gstLines,
          ] satisfies Prisma.InputJsonValue,
          totals: {
            subtotalPaise: payment.amountPaise + payment.platformFeePaise,
            gstPaise: payment.gstPaise,
            totalPaise: payment.totalPaise,
          } satisfies Prisma.InputJsonValue,
        },
      }),
    ]);
    await this.jobs.logStatusChange(
      adminId,
      payment.contractId,
      payment.contract.status,
      ContractStatus.ACTIVE,
    );
    await this.notifications.notify({
      userId: payment.contract.business.userId,
      type: NotificationType.PAYMENT_VERIFIED,
      title: "Payment verified",
      body: `Your payment for "${contractTitle}" is verified. The creator can now start work.`,
      link: `/business/contracts/${payment.contractId}`,
    });
    void this.redis.cacheDel(CacheKeys.businessDashboard(payment.payerBusinessId));
  }

  async rejectPayment(
    adminId: string,
    paymentId: string,
    input: RejectPaymentInput,
  ): Promise<void> {
    const payment = await this.prisma.payment.findUnique({
      where: { id: paymentId },
      include: {
        contract: {
          include: {
            job: { select: { title: true } },
            offer: { select: { title: true } },
            business: { select: { userId: true } },
          },
        },
      },
    });
    if (!payment) throw paymentNotFound();
    if (payment.status !== "SUBMITTED") {
      throw new AppException(
        HttpStatus.UNPROCESSABLE_ENTITY,
        ErrorCode.PAYMENT_NOT_PENDING,
        "This payment has already been reviewed",
      );
    }
    assertTransition(payment.contract.status, ContractStatus.AWAITING_PAYMENT);

    await this.prisma.$transaction([
      this.prisma.payment.update({
        where: { id: paymentId },
        data: { status: "REJECTED", verifiedById: adminId, rejectionReason: input.reason },
      }),
      this.prisma.contract.update({
        where: { id: payment.contractId },
        data: { status: ContractStatus.AWAITING_PAYMENT },
      }),
    ]);
    await this.jobs.logStatusChange(
      adminId,
      payment.contractId,
      payment.contract.status,
      ContractStatus.AWAITING_PAYMENT,
    );
    await this.audit.log({
      actorId: adminId,
      action: "payment.rejected",
      entity: "Payment",
      entityId: paymentId,
      data: { reason: input.reason },
    });
    await this.notifications.notify({
      userId: payment.contract.business.userId,
      type: NotificationType.PAYMENT_REJECTED,
      title: "Payment rejected",
      body: `Your payment for "${payment.contract.job?.title ?? payment.contract.offer?.title ?? "Direct offer"}" was rejected: ${input.reason}. Please submit it again with the correct UTR and screenshot.`,
      link: `/business/contracts/${payment.contractId}/payment`,
    });
    void this.redis.cacheDel(CacheKeys.businessDashboard(payment.payerBusinessId));
  }

  // ------------------------------------------------------------------ payouts due

  async payoutsDue(query: CursorQuery): Promise<Paginated<PayoutDueItem, CursorMeta>> {
    const rates = await this.settings.paymentRates();
    const rows = await this.prisma.contract.findMany({
      where: { status: ContractStatus.APPROVED },
      include: {
        job: { select: { title: true } },
        creator: { select: { displayName: true, username: true } },
        business: { select: { businessName: true } },
      },
      orderBy: { updatedAt: "asc" },
      ...toPrismaCursor(query),
    });
    const page = paginateCursor(rows, query);
    const items: PayoutDueItem[] = page.items.map((c) => ({
      contractId: c.id,
      jobTitle: c.job?.title ?? "Direct offer",
      creatorName: c.creator.displayName || c.creator.username,
      businessName: c.business.businessName,
      breakdown: computePayoutBreakdown(c.agreedPaise, rates),
    }));
    return new Paginated(items, page.meta);
  }

  /** Marks a contract's payout paid in one action: computes the breakdown, creates the Payout
   *  row, and moves the contract APPROVED -> PAYOUT_PENDING -> PAID_OUT (both declared edges,
   *  applied in the same transaction so the stored state never rests on the transient one). */
  async markPaid(
    adminId: string,
    contractId: string,
    input: RecordPayoutInput,
  ): Promise<PayoutTransactionView> {
    const contract = await this.prisma.contract.findUnique({
      where: { id: contractId },
      include: { job: { select: { title: true } }, creator: { select: { userId: true } } },
    });
    if (!contract) throw contractNotFound();
    if (contract.status !== ContractStatus.APPROVED) {
      throw new AppException(
        HttpStatus.UNPROCESSABLE_ENTITY,
        ErrorCode.PAYOUT_NOT_DUE,
        "Only an approved contract can be paid out",
      );
    }
    assertTransition(contract.status, ContractStatus.PAYOUT_PENDING);
    assertTransition(ContractStatus.PAYOUT_PENDING, ContractStatus.PAID_OUT);

    const rates = await this.settings.paymentRates();
    const breakdown = computePayoutBreakdown(contract.agreedPaise, rates);
    const paidAt = new Date();

    const [payout] = await this.prisma.$transaction([
      this.prisma.payout.create({
        data: {
          contractId,
          creatorId: contract.creatorId,
          grossPaise: breakdown.grossPaise,
          commissionPaise: breakdown.commissionPaise,
          tdsPaise: breakdown.tdsPaise,
          netPaise: breakdown.netPaise,
          utr: input.utr,
          status: "PAID",
          paidById: adminId,
          paidAt,
        },
      }),
      this.prisma.contract.update({
        where: { id: contractId },
        data: { status: ContractStatus.PAID_OUT },
      }),
    ]);

    await this.jobs.logStatusChange(
      adminId,
      contractId,
      ContractStatus.APPROVED,
      ContractStatus.PAYOUT_PENDING,
    );
    await this.jobs.logStatusChange(
      adminId,
      contractId,
      ContractStatus.PAYOUT_PENDING,
      ContractStatus.PAID_OUT,
    );
    await this.notifications.notify({
      userId: contract.creator.userId,
      type: NotificationType.PAYOUT_SENT,
      title: "You've been paid!",
      body: `₹${(breakdown.netPaise / 100).toFixed(2)} for "${contract.job?.title ?? "Direct offer"}" is on its way.`,
      link: "/creator/earnings",
    });

    return {
      id: payout.id,
      contractId: payout.contractId,
      jobTitle: contract.job?.title ?? "Direct offer",
      grossPaise: payout.grossPaise,
      commissionPaise: payout.commissionPaise,
      tdsPaise: payout.tdsPaise,
      netPaise: payout.netPaise,
      utr: payout.utr,
      status: payout.status,
      paidAt: payout.paidAt?.toISOString() ?? null,
      createdAt: payout.createdAt.toISOString(),
    };
  }

  // ------------------------------------------------------------------ helpers

  /** `AUR/2026-27/0001`. Counted per financial year (Apr-Mar) rather than a global sequence, so
   *  the number tells you the year at a glance — the usual convention for an Indian invoice. */
  private async nextInvoiceNumber(): Promise<string> {
    const prefix = await this.settings.invoicePrefix();
    const now = new Date();
    const fyStartYear = now.getMonth() >= 3 ? now.getFullYear() : now.getFullYear() - 1;
    const fy = `${fyStartYear}-${String((fyStartYear + 1) % 100).padStart(2, "0")}`;
    const fyStart = new Date(fyStartYear, 3, 1);
    const count = await this.prisma.invoice.count({ where: { createdAt: { gte: fyStart } } });
    return `${prefix}/${fy}/${String(count + 1).padStart(4, "0")}`;
  }

  private toPaymentView(p: {
    id: string;
    contractId: string;
    amountPaise: number;
    gstPaise: number;
    platformFeePaise: number;
    totalPaise: number;
    utr: string;
    screenshotMediaId: string | null;
    status: string;
    createdAt: Date;
  }): PaymentView {
    return {
      id: p.id,
      contractId: p.contractId,
      amountPaise: p.amountPaise,
      gstPaise: p.gstPaise,
      platformFeePaise: p.platformFeePaise,
      totalPaise: p.totalPaise,
      utr: p.utr,
      screenshotMediaId: p.screenshotMediaId,
      status: p.status as PaymentView["status"],
      createdAt: p.createdAt.toISOString(),
    };
  }
}
