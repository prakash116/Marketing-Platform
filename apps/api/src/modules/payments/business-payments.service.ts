import {
  buildUpiLink,
  computePaymentBreakdown,
  ContractStatus,
  ErrorCode,
  type PaymentPageView,
  type SubmitPaymentInput,
} from "@aurevia/shared";
import { HttpStatus, Injectable } from "@nestjs/common";
import { AppException } from "../../common/exceptions/app.exception";
import { ownedWhere } from "../../common/utils/ownership";
import { ConfigService } from "../../config/config.service";
import { SettingsService } from "../../infra/settings/settings.service";
import { PrismaService } from "../../infra/prisma/prisma.service";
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
  ) {}

  async paymentPage(userId: string, contractId: string): Promise<PaymentPageView> {
    const business = await this.business.findProfile(userId);
    const contract = await this.prisma.contract.findFirst({
      where: ownedWhere(contractId, { ownerField: "businessId", ownerId: business.id }),
      include: { job: { select: { title: true } } },
    });
    if (!contract) throw contractNotFound();

    const rates = await this.settings.paymentRates();
    const breakdown = computePaymentBreakdown(contract.agreedPaise, rates);
    const companyUpiId = this.config.get("COMPANY_UPI_ID");
    const companyUpiName = this.config.get("COMPANY_UPI_NAME");

    return {
      contractId: contract.id,
      jobTitle: contract.job?.title ?? "Direct offer",
      breakdown,
      companyUpiId,
      companyUpiName,
      upiLink: buildUpiLink({
        payeeVpa: companyUpiId,
        payeeName: companyUpiName,
        amountPaise: breakdown.totalPaise,
        note: `Aurevia ${contract.job?.title ?? "Direct offer"}`.slice(0, 50),
      }),
    };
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
    await this.audit.log({
      actorId: userId,
      action: "contract.status_changed",
      entity: "Contract",
      entityId: contractId,
      data: { from: contract.status, to: ContractStatus.PAYMENT_SUBMITTED },
    });
  }
}
