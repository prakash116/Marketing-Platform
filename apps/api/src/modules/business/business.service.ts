import { ErrorCode, type UpdateBusinessInput, type BusinessMe } from "@aurevia/shared";
import { HttpStatus, Injectable } from "@nestjs/common";
import { Prisma, type BusinessProfile } from "@prisma/client";
import { AppException } from "../../common/exceptions/app.exception";
import { PrismaService } from "../../infra/prisma/prisma.service";
import { MediaService } from "../media/media.service";

type BusinessWithRelations = Prisma.BusinessProfileGetPayload<{
  include: { city: true; logo: true };
}>;

const include = { city: true, logo: true } satisfies Prisma.BusinessProfileInclude;

const notFound = () =>
  new AppException(HttpStatus.NOT_FOUND, ErrorCode.PROFILE_NOT_FOUND, "Business profile not found");

/**
 * Deliberately minimal (see docs/creator-dashboard-audit.md section I): just enough for a
 * business to post a job, review applicants, pay and review deliveries. No company directory,
 * no team members, no billing history beyond the Invoice rows Payments creates.
 */
@Injectable()
export class BusinessService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly media: MediaService,
  ) {}

  /** Every User with the BUSINESS role gets a BusinessProfile row at role-grant time
   *  (see RoleProfilesService); this only loads it. */
  async findProfile(userId: string): Promise<BusinessProfile> {
    // A soft-deleted business is gone for every business action until it is restored.
    const profile = await this.prisma.businessProfile.findFirst({
      where: { userId, deletedAt: null },
    });
    if (!profile) throw notFound();
    return profile;
  }

  async getMe(userId: string): Promise<BusinessMe> {
    const profile = await this.loadFull(userId);
    return this.toView(profile);
  }

  async updateMe(userId: string, input: UpdateBusinessInput): Promise<BusinessMe> {
    const profile = await this.findProfile(userId);

    if (input.cityId) {
      const city = await this.prisma.city.findFirst({
        where: { id: input.cityId, isActive: true },
      });
      if (!city) {
        throw new AppException(
          HttpStatus.UNPROCESSABLE_ENTITY,
          ErrorCode.VALIDATION_ERROR,
          "Unknown city",
        );
      }
    }
    // Business logos reuse the AVATAR media purpose: a separate LOGO purpose would be a schema
    // change for a cosmetic distinction the upload pipeline (crop/resize to a square) doesn't
    // actually need to treat differently.
    if (input.logoMediaId) await this.media.assertUsable(userId, [input.logoMediaId], "AVATAR");

    const updated = await this.prisma.businessProfile.update({
      where: { id: profile.id },
      data: {
        businessName: input.businessName,
        category: input.category,
        cityId: input.cityId,
        logoMediaId: input.logoMediaId,
        gstin: input.gstin,
        // Legacy string input is wrapped into the new Json shape; T2 replaces this endpoint.
        billingAddress:
          input.billingAddress === undefined
            ? undefined
            : input.billingAddress === null
              ? Prisma.JsonNull
              : { line1: input.billingAddress },
      },
      include,
    });
    return this.toView(updated);
  }

  private async loadFull(userId: string): Promise<BusinessWithRelations> {
    const profile = await this.prisma.businessProfile.findUnique({ where: { userId }, include });
    if (!profile) throw notFound();
    return profile;
  }

  /** Render the stored Json billing address back to the legacy single-line string. */
  private static billingText(v: Prisma.JsonValue | null): string | null {
    if (!v || typeof v !== "object" || Array.isArray(v)) return null;
    const a = v as Record<string, unknown>;
    const parts = [a.line1, a.line2, a.city, a.state, a.pincode].filter(
      (x): x is string => typeof x === "string" && x.length > 0,
    );
    return parts.length ? parts.join(", ") : null;
  }

  private toView(p: BusinessWithRelations): BusinessMe {
    return {
      id: p.id,
      businessName: p.businessName,
      category: p.category,
      city: p.city ? { id: p.city.id, name: p.city.name, state: p.city.state } : null,
      logoUrl: this.media.publicUrl(p.logo),
      gstin: p.gstin,
      billingAddress: BusinessService.billingText(p.billingAddress),
      onboardingCompleted: Boolean(p.businessName && p.category),
    };
  }
}
