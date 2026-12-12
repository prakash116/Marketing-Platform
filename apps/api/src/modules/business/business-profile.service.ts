import {
  BUSINESS_LIMITS,
  BUSINESS_ONBOARDING_STEPS,
  ErrorCode,
  computeBusinessCompletion,
  parseBusinessVisibility,
  slugifyBusinessName,
  type BusinessBillingView,
  type BusinessOnboardingStepInput,
  type BusinessProfileMe,
  type BusinessSocials,
  type PatchBusinessProfileInput,
  type UpdateBusinessBillingInput,
  businessSocialsSchema,
  billingAddressSchema,
} from "@aurevia/shared";
import { HttpStatus, Injectable } from "@nestjs/common";
import { Prisma, type BusinessProfile } from "@prisma/client";
import { PublicBusinessService } from "./public-business.service";
import { AppException } from "../../common/exceptions/app.exception";
import { PrismaService } from "../../infra/prisma/prisma.service";
import { MediaService } from "../media/media.service";

const include = {
  city: true,
  categoryRef: true,
  logo: true,
  cover: true,
} satisfies Prisma.BusinessProfileInclude;

type FullProfile = Prisma.BusinessProfileGetPayload<{ include: typeof include }>;

const DAY_MS = 24 * 60 * 60 * 1000;

function notFound(): AppException {
  return new AppException(
    HttpStatus.NOT_FOUND,
    ErrorCode.PROFILE_NOT_FOUND,
    "Business profile not found",
  );
}

/**
 * The richer /businesses/me surface added for the client side. The legacy minimal
 * /business/me endpoints in business.service.ts keep working until the web app moves over.
 */
@Injectable()
export class BusinessProfileService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly media: MediaService,
    private readonly publicBusiness: PublicBusinessService,
  ) {}

  private async load(userId: string): Promise<FullProfile> {
    const profile = await this.prisma.businessProfile.findFirst({
      where: { userId, deletedAt: null },
      include,
    });
    if (!profile) throw notFound();
    return profile;
  }

  async getMe(userId: string): Promise<BusinessProfileMe> {
    return this.toView(await this.load(userId));
  }

  async patchMe(userId: string, input: PatchBusinessProfileInput): Promise<BusinessProfileMe> {
    const profile = await this.load(userId);

    if (input.cityId) {
      const city = await this.prisma.city.findFirst({
        where: { id: input.cityId, isActive: true },
      });
      if (!city) this.invalid("Unknown city");
    }
    if (input.categoryId) {
      const category = await this.prisma.category.findFirst({
        where: { id: input.categoryId, isActive: true },
      });
      if (!category) this.invalid("Unknown category");
    }
    if (input.logoMediaId) await this.media.assertUsable(userId, [input.logoMediaId], "LOGO");
    if (input.coverMediaId) await this.media.assertUsable(userId, [input.coverMediaId], "COVER");

    const { visibility, ...fields } = input;
    const updated = await this.prisma.businessProfile.update({
      where: { id: profile.id },
      data: {
        ...fields,
        publicVisibility: visibility
          ? { ...parseBusinessVisibility(profile.publicVisibility), ...visibility }
          : undefined,
        socials:
          input.socials === undefined
            ? undefined
            : input.socials === null
              ? Prisma.JsonNull
              : input.socials,
      },
      include,
    });
    await this.publicBusiness.bust(updated.slug);
    return this.toView(await this.recomputeCompletion(updated));
  }

  async slugAvailable(slug: string, ownUserId: string): Promise<{ available: boolean }> {
    const holder = await this.prisma.businessProfile.findUnique({ where: { slug } });
    return { available: !holder || holder.userId === ownUserId };
  }

  async setSlug(userId: string, slug: string): Promise<BusinessProfileMe> {
    const profile = await this.load(userId);
    if (profile.slug === slug) return this.toView(profile);

    if (profile.slugChangedAt) {
      const allowedAt =
        profile.slugChangedAt.getTime() + BUSINESS_LIMITS.slugChangeCooldownDays * DAY_MS;
      if (Date.now() < allowedAt) {
        throw new AppException(
          HttpStatus.CONFLICT,
          ErrorCode.SLUG_CHANGE_TOO_SOON,
          "The link was changed recently; try again later",
          { allowedAt: new Date(allowedAt).toISOString() },
        );
      }
    }

    try {
      const updated = await this.prisma.businessProfile.update({
        where: { id: profile.id },
        data: { slug, slugChangedAt: profile.slug ? new Date() : null },
        include,
      });
      await this.publicBusiness.bust(profile.slug);
      await this.publicBusiness.bust(slug);
      return this.toView(updated);
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
        throw new AppException(HttpStatus.CONFLICT, ErrorCode.SLUG_TAKEN, "That link is taken");
      }
      throw e;
    }
  }

  async setOnboardingStep(
    userId: string,
    { step }: BusinessOnboardingStepInput,
  ): Promise<BusinessProfileMe> {
    const profile = await this.load(userId);
    // Never move the wizard backwards from a reload racing a submit.
    const next = Math.max(step, profile.onboardingStep);
    const done = next >= BUSINESS_ONBOARDING_STEPS;
    const updated = await this.prisma.businessProfile.update({
      where: { id: profile.id },
      data: {
        onboardingStep: next,
        ...(done && !profile.onboardingCompletedAt
          ? { onboardingCompletedAt: new Date(), status: "ACTIVE" }
          : {}),
      },
      include,
    });
    return this.toView(updated);
  }

  async getBilling(userId: string): Promise<BusinessBillingView> {
    const p = await this.load(userId);
    return {
      legalName: p.legalName,
      gstin: p.gstin,
      billingAddress: this.parseBillingAddress(p.billingAddress),
      invoiceEmail: p.invoiceEmail,
    };
  }

  async putBilling(
    userId: string,
    input: UpdateBusinessBillingInput,
  ): Promise<BusinessBillingView> {
    const profile = await this.load(userId);
    const updated = await this.prisma.businessProfile.update({
      where: { id: profile.id },
      data: {
        legalName: input.legalName,
        gstin: input.gstin ?? null,
        billingAddress: input.billingAddress,
        invoiceEmail: input.invoiceEmail,
      },
      include,
    });
    await this.recomputeCompletion(updated);
    return this.getBilling(userId);
  }

  /** Persist the completion % so lists and the dashboard can read it without recomputing. */
  private async recomputeCompletion(p: FullProfile): Promise<FullProfile> {
    const completionPercent = computeBusinessCompletion({
      businessName: p.businessName,
      categoryId: p.categoryId,
      cityId: p.cityId,
      logoMediaId: p.logoMediaId,
      coverMediaId: p.coverMediaId,
      about: p.about,
      socials: this.parseSocials(p.socials),
      legalName: p.legalName,
      billingAddress: p.billingAddress,
      invoiceEmail: p.invoiceEmail,
      verificationStatus: p.verificationStatus,
    });
    if (completionPercent === p.completionPercent) return p;
    return this.prisma.businessProfile.update({
      where: { id: p.id },
      data: { completionPercent },
      include,
    });
  }

  private parseSocials(v: Prisma.JsonValue | null): BusinessSocials | null {
    const parsed = businessSocialsSchema.safeParse(v);
    return parsed.success ? parsed.data : null;
  }

  private parseBillingAddress(v: Prisma.JsonValue | null) {
    const parsed = billingAddressSchema.safeParse(v);
    return parsed.success ? parsed.data : null;
  }

  private invalid(message: string): never {
    throw new AppException(HttpStatus.UNPROCESSABLE_ENTITY, ErrorCode.VALIDATION_ERROR, message);
  }

  /** Suggest a free slug from the business name (used by the onboarding wizard). */
  async suggestSlug(userId: string): Promise<{ slug: string }> {
    const profile = await this.load(userId);
    const base = slugifyBusinessName(profile.businessName ?? "my-business");
    let candidate = base;
    for (let i = 2; i < 50; i += 1) {
      const { available } = await this.slugAvailable(candidate, userId);
      if (available) return { slug: candidate };
      candidate = `${base.slice(0, BUSINESS_LIMITS.slugMax - 3)}-${i}`;
    }
    return { slug: `${base.slice(0, BUSINESS_LIMITS.slugMax - 7)}-${Date.now() % 100000}` };
  }

  private toView(p: FullProfile): BusinessProfileMe {
    const slugChangeAllowedAt = p.slugChangedAt
      ? new Date(p.slugChangedAt.getTime() + BUSINESS_LIMITS.slugChangeCooldownDays * DAY_MS)
      : null;
    return {
      id: p.id,
      slug: p.slug,
      slugChangeAllowedAt:
        slugChangeAllowedAt && slugChangeAllowedAt.getTime() > Date.now()
          ? slugChangeAllowedAt.toISOString()
          : null,
      businessName: p.businessName,
      accountType: p.accountType,
      category: p.categoryRef
        ? { id: p.categoryRef.id, slug: p.categoryRef.slug, name: p.categoryRef.name }
        : null,
      city: p.city ? { id: p.city.id, name: p.city.name, state: p.city.state } : null,
      state: p.state ?? p.city?.state ?? null,
      addressLine: p.addressLine,
      logoUrl: this.media.publicUrl(p.logo),
      coverUrl: this.media.publicUrl(p.cover),
      tagline: p.tagline,
      about: p.about,
      website: p.website,
      socials: this.parseSocials(p.socials),
      foundedYear: p.foundedYear,
      teamSize: p.teamSize,
      languages: p.languages,
      verificationStatus: p.verificationStatus,
      status: p.status,
      onboardingStep: p.onboardingStep,
      onboardingCompleted: Boolean(p.onboardingCompletedAt),
      completionPercent: p.completionPercent,
      visibility: parseBusinessVisibility(p.publicVisibility),
    };
  }
}

export type { BusinessProfile };
