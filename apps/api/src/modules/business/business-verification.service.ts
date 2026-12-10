import {
  ErrorCode,
  NotificationType,
  businessSocialsSchema,
  computeBusinessCompletion,
  type BusinessVerificationView,
  type SubmitBusinessVerificationInput,
} from "@aurevia/shared";
import { HttpStatus, Injectable } from "@nestjs/common";
import { AppException } from "../../common/exceptions/app.exception";
import { PrismaService } from "../../infra/prisma/prisma.service";
import { MediaService } from "../media/media.service";
import { NotificationsService } from "../notifications/notifications.service";

/**
 * Business side of verification only. There are deliberately no admin HTTP routes in this PR:
 * review() is called by `pnpm --filter @aurevia/api admin:dev` for local testing.
 * TODO(admin): expose review in the admin module when the super-admin screens are built.
 */
@Injectable()
export class BusinessVerificationService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly media: MediaService,
    private readonly notifications: NotificationsService,
  ) {}

  private async profileOf(userId: string) {
    const profile = await this.prisma.businessProfile.findFirst({
      where: { userId, deletedAt: null },
    });
    if (!profile) {
      throw new AppException(
        HttpStatus.NOT_FOUND,
        ErrorCode.PROFILE_NOT_FOUND,
        "Business profile not found",
      );
    }
    return profile;
  }

  async submit(
    userId: string,
    input: SubmitBusinessVerificationInput,
  ): Promise<BusinessVerificationView> {
    const profile = await this.profileOf(userId);
    if (profile.verificationStatus === "VERIFIED") {
      throw new AppException(
        HttpStatus.CONFLICT,
        ErrorCode.ALREADY_VERIFIED,
        "Your business is already verified",
      );
    }
    await this.media.assertUsable(userId, input.proofMediaIds, "VERIFICATION");

    await this.prisma.$transaction(async (tx) => {
      const pending = await tx.businessVerificationRequest.count({
        where: { businessId: profile.id, status: "PENDING" },
      });
      if (pending) {
        throw new AppException(
          HttpStatus.CONFLICT,
          ErrorCode.VERIFICATION_ALREADY_PENDING,
          "A verification request is already under review",
        );
      }
      await tx.businessVerificationRequest.create({
        data: {
          businessId: profile.id,
          proofMediaIds: input.proofMediaIds,
          note: input.note ?? null,
        },
      });
      await tx.businessProfile.update({
        where: { id: profile.id },
        data: { verificationStatus: "PENDING" },
      });
    });
    return this.get(userId);
  }

  async get(userId: string): Promise<BusinessVerificationView> {
    const profile = await this.profileOf(userId);
    const last = await this.prisma.businessVerificationRequest.findFirst({
      where: { businessId: profile.id },
      orderBy: { createdAt: "desc" },
    });
    return {
      status: profile.verificationStatus,
      reason:
        profile.verificationStatus === "REJECTED" && last?.status === "REJECTED"
          ? (last.reviewReason ?? null)
          : null,
      submittedAt: last ? last.createdAt.toISOString() : null,
    };
  }

  /** Dev-script / future-admin entry point: approve or reject the pending request. */
  async review(
    businessId: string,
    action: "APPROVE" | "REJECT",
    reviewerUserId: string | null,
    reason?: string,
  ): Promise<void> {
    const pending = await this.prisma.businessVerificationRequest.findFirst({
      where: { businessId, status: "PENDING" },
      orderBy: { createdAt: "desc" },
    });
    if (!pending) {
      throw new AppException(
        HttpStatus.CONFLICT,
        ErrorCode.NO_PENDING_VERIFICATION,
        "No pending verification request",
      );
    }
    const approved = action === "APPROVE";
    await this.prisma.$transaction(async (tx) => {
      await tx.businessVerificationRequest.update({
        where: { id: pending.id },
        data: {
          status: approved ? "APPROVED" : "REJECTED",
          reviewedById: reviewerUserId,
          reviewReason: reason ?? null,
          reviewedAt: new Date(),
        },
      });
      const profile = await tx.businessProfile.update({
        where: { id: businessId },
        data: { verificationStatus: approved ? "VERIFIED" : "REJECTED" },
      });
      if (approved) {
        // Verified adds 15 to the stored completion %.
        await tx.businessProfile.update({
          where: { id: businessId },
          data: {
            completionPercent: computeBusinessCompletion({
              businessName: profile.businessName,
              categoryId: profile.categoryId,
              cityId: profile.cityId,
              logoMediaId: profile.logoMediaId,
              coverMediaId: profile.coverMediaId,
              about: profile.about,
              socials: businessSocialsSchema.safeParse(profile.socials).data ?? null,
              legalName: profile.legalName,
              billingAddress: profile.billingAddress,
              invoiceEmail: profile.invoiceEmail,
              verificationStatus: "VERIFIED",
            }),
          },
        });
      }
    });
    const business = await this.prisma.businessProfile.findUniqueOrThrow({
      where: { id: businessId },
      select: { userId: true },
    });
    await this.notifications.notify({
      userId: business.userId,
      type: NotificationType.BUSINESS_VERIFICATION_RESULT,
      title: approved ? "Your business is verified" : "Verification not approved",
      body: approved
        ? "Your verified badge is now live on your public profile."
        : `Your verification request was not approved${reason ? `: ${reason}` : "."} You can submit again.`,
      link: "/business/settings/verification",
    });
  }
}
