import {
  buildUpiLink,
  type BusinessPaymentListQuery,
  type BusinessPaymentView,
  computePaymentBreakdown,
  ContractStatus,
  type CursorMeta,
  ErrorCode,
  type PaymentPageView,
  splitGst,
  type SubmitPaymentInput,
} from "@aurevia/shared";
import { HttpStatus, Injectable } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { Paginated, paginateCursor, toPrismaCursor } from "../../common/utils/pagination";
import { AppException } from "../../common/exceptions/app.exception";
import { CacheKeys } from "../../common/cache-keys";
import { ownedWhere } from "../../common/utils/ownership";
import { ConfigService } from "../../config/config.service";
import { SettingsService } from "../../infra/settings/settings.service";
import { PrismaService } from "../../infra/prisma/prisma.service";
import { RedisService } from "../../infra/redis/redis.service";
import { AuditService } from "../audit/audit.service";
import { BusinessService } from "../business/business.service";
import { MediaService } from "../media/media.service";
import { assertTransition } from "../jobs/contract-state";

const contractNotFound = () =>
  new AppException(HttpStatus.NOT_FOUND, ErrorCode.PROFILE_NOT_FOUND, "Contract not found");

@Injectable()
export class BusinessPaymentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly media: MediaService,
    private readonly business: BusinessService,
    private readonly settings: SettingsService,
    private readonly config: ConfigService,
    private readonly audit: AuditService,
    private readonly redis: RedisService,
  ) {}

  async paymentPage(userId: string, contractId: string): Promise<PaymentPageView> {
    const business = await this.business.findProfile(userId);
    const contract = await this.prisma.contract.findFirst({
      where: ownedWhere(contractId, { ownerField: "businessId", ownerId: business.id }),
      include: {
        job: { select: { title: true } },
        offer: { select: { title: true } },
        creator: { select: { displayName: true, username: true } },
        payments: { orderBy: { createdAt: "desc" }, take: 1 },
        invoices: { orderBy: { createdAt: "desc" }, take: 1, select: { id: true, number: true } },
      },
    });
    if (!contract) throw contractNotFound();
    const title = contract.job?.title ?? contract.offer?.title ?? "Direct offer";
    const latest = contract.payments[0];

    const rates = await this.settings.paymentRates();
    const breakdown = computePaymentBreakdown(contract.agreedPaise, rates);
    const companyUpiId = this.config.get("COMPANY_UPI_ID");
    const companyUpiName = this.config.get("COMPANY_UPI_NAME");
    const businessState = await this.resolveBusinessState(business.id);

    const upiLink = buildUpiLink({
      payeeVpa: companyUpiId,
      payeeName: companyUpiName,
      amountPaise: breakdown.totalPaise,
      note: `Aurevia ${title}`.slice(0, 50),
    });
    return {
      contractId: contract.id,
      jobTitle: title,
      creatorName: contract.creator.displayName ?? contract.creator.username ?? "Creator",
      contractStatus: contract.status,
      latestPayment: latest
        ? {
            id: latest.id,
            utr: latest.utr,
            status: latest.status,
            rejectionReason: latest.rejectionReason,
            createdAt: latest.createdAt.toISOString(),
          }
        : null,
      invoice: contract.invoices[0] ?? null,
      breakdown,
      companyUpiId,
      companyUpiName,
      upiLink,
      // The frontend renders this string as a QR code; it is the same UPI deep link.
      qrData: upiLink,
      gstSplit: splitGst(breakdown.gstPaise, businessState, this.config.get("COMPANY_STATE")),
    };
  }

  /** The business's state for GST purposes: explicit profile state, else its city's state. */
  private async resolveBusinessState(businessId: string): Promise<string | null> {
    const profile = await this.prisma.businessProfile.findUnique({
      where: { id: businessId },
      select: { state: true, city: { select: { state: true } } },
    });
    return profile?.state ?? profile?.city?.state ?? null;
  }

  async listPayments(
    userId: string,
    query: BusinessPaymentListQuery,
  ): Promise<Paginated<BusinessPaymentView, CursorMeta>> {
    const business = await this.business.findProfile(userId);
    const rows = await this.prisma.payment.findMany({
      where: { payerBusinessId: business.id, ...(query.status ? { status: query.status } : {}) },
      include: {
        contract: {
          select: {
            status: true,
            job: { select: { title: true } },
            offer: { select: { title: true } },
            creator: { select: { displayName: true, username: true } },
            invoices: { orderBy: { createdAt: "desc" }, take: 1, select: { id: true } },
          },
        },
      },
      orderBy: { createdAt: "desc" },
      ...toPrismaCursor(query),
    });
    const items: BusinessPaymentView[] = rows.map((p) => ({
      id: p.id,
      contractId: p.contractId,
      title: p.contract.job?.title ?? p.contract.offer?.title ?? "Direct offer",
      creatorName: p.contract.creator.displayName ?? p.contract.creator.username ?? "Creator",
      totalPaise: p.totalPaise,
      utr: p.utr,
      status: p.status,
      invoiceId: p.status === "VERIFIED" ? (p.contract.invoices[0]?.id ?? null) : null,
      rejectionReason: p.rejectionReason,
      refund:
        p.status === "REFUNDED" && p.refundUtr && p.refundedAt
          ? { utr: p.refundUtr, amountPaise: p.totalPaise, refundedAt: p.refundedAt.toISOString() }
          : null,
      canResubmit: p.status === "REJECTED" && p.contract.status === ContractStatus.AWAITING_PAYMENT,
      createdAt: p.createdAt.toISOString(),
    }));
    return paginateCursor(items, query);
  }

  async submitPayment(
    userId: string,
    contractId: string,
    input: SubmitPaymentInput,
  ): Promise<void> {
    const business = await this.business.findProfile(userId);
    const contract = await this.prisma.contract.findFirst({
      where: ownedWhere(contractId, { ownerField: "businessId", ownerId: business.id }),
    });
    if (!contract) throw contractNotFound();
    if (contract.status !== ContractStatus.AWAITING_PAYMENT) {
      throw new AppException(
        HttpStatus.UNPROCESSABLE_ENTITY,
        ErrorCode.PAYMENT_ALREADY_SUBMITTED,
        "A payment has already been submitted for this contract",
      );
    }
    if (input.screenshotMediaId) {
      // VERIFICATION, not SAMPLE: a payment screenshot can show bank/account details and must
      // stay private (MediaService marks VERIFICATION media isPrivate automatically).
      await this.media.assertUsable(userId, [input.screenshotMediaId], "VERIFICATION");
    }

    const rates = await this.settings.paymentRates();
    const breakdown = computePaymentBreakdown(contract.agreedPaise, rates);
    assertTransition(contract.status, ContractStatus.PAYMENT_SUBMITTED);

    try {
      await this.prisma.$transaction([
        this.prisma.payment.create({
          data: {
            contractId,
            payerBusinessId: business.id,
            amountPaise: breakdown.amountPaise,
            gstPaise: breakdown.gstPaise,
            platformFeePaise: breakdown.platformFeePaise,
            totalPaise: breakdown.totalPaise,
            utr: input.utr,
            screenshotMediaId: input.screenshotMediaId,
          },
        }),
        this.prisma.contract.update({
          where: { id: contractId },
          data: { status: ContractStatus.PAYMENT_SUBMITTED },
        }),
      ]);
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
        throw new AppException(
          HttpStatus.CONFLICT,
          ErrorCode.PAYMENT_ALREADY_SUBMITTED,
          "This UTR has already been used for another payment",
        );
      }
      throw err;
    }
    await this.audit.log({
      actorId: userId,
      action: "contract.status_changed",
      entity: "Contract",
      entityId: contractId,
      data: { from: contract.status, to: ContractStatus.PAYMENT_SUBMITTED },
    });
    void this.redis.cacheDel(CacheKeys.businessDashboard(business.id));
  }
}
