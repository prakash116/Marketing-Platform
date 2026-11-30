import { ErrorCode, type UpdateBusinessInput, type BusinessMe } from "@aurevia/shared";
import { HttpStatus, Injectable } from "@nestjs/common";
import { type BusinessProfile, type Prisma } from "@prisma/client";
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
    const profile = await this.prisma.businessProfile.findUnique({ where: { userId } });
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
        billingAddress: input.billingAddress,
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

  private toView(p: BusinessWithRelations): BusinessMe {
    return {
      id: p.id,
      businessName: p.businessName,
      category: p.category,
      city: p.city ? { id: p.city.id, name: p.city.name, state: p.city.state } : null,
      logoUrl: this.media.publicUrl(p.logo),
      gstin: p.gstin,
      billingAddress: p.billingAddress,
      onboardingCompleted: Boolean(p.businessName && p.category),
    };
  }
}
