import {
  CREATOR_LIMITS,
  type CreatorMe,
  LANGUAGES,
  type MediaRef,
  type PublicCreatorProfile,
  type VerificationView,
  type WorkMetrics,
  PLATFORMS,
  type Platform,
  type PublicPortfolioSectionKey,
  type PublicViewerState,
  audienceSchema,
  deliverableLabel,
  normalizeSections,
  workMetricsSchema,
} from "@aurevia/shared";
import { Injectable } from "@nestjs/common";
import { publicBusinessSlug } from "../../common/utils/relations";
import { type MediaFile, type VerificationRequest } from "@prisma/client";
import { ConfigService } from "../../config/config.service";
import { FieldEncryptionService, maskPan } from "../../infra/crypto/field-encryption.service";
import { MediaService } from "../media/media.service";
import { computeCompletion } from "./completion";
import { type CreatorWithRelations, type PublicPortfolioExtras } from "./creator.include";

const DAY_MS = 86_400_000;

@Injectable()
export class CreatorSerializer {
  private readonly appUrl: string;

  constructor(
    private readonly media: MediaService,
    private readonly crypto: FieldEncryptionService,
    config: ConfigService,
  ) {
    this.appUrl = config.get("APP_URL").replace(/\/+$/, "");
  }

  portfolioUrl(username: string | null): string | null {
    return username ? `${this.appUrl}/c/${username}` : null;
  }

  mediaRef(media: MediaFile | null | undefined): MediaRef | null {
    if (!media) return null;
    return {
      id: media.id,
      status: media.status,
      url: this.media.publicUrl(media),
      thumbUrl: this.media.publicUrl(media, "thumb"),
    };
  }

  completion(p: CreatorWithRelations) {
    return computeCompletion({
      displayName: p.displayName,
      username: p.username,
      cityId: p.cityId,
      bio: p.bio,
      avatarMediaId: p.avatarMediaId,
      platforms: p.platforms.length,
      types: p.types.length,
      categories: p.categories.length,
      rates: p.rates.length,
      samples: p.samples.length,
      hasPayout: Boolean(p.payout),
      verified: p.verificationStatus === "VERIFIED",
    });
  }

  verification(
    request: VerificationRequest | undefined,
    screenshots: MediaFile[] = [],
  ): VerificationView | null {
    if (!request) return null;
    return {
      id: request.id,
      status: request.status,
      note: request.note,
      reviewReason: request.reviewReason,
      createdAt: request.createdAt.toISOString(),
      reviewedAt: request.reviewedAt?.toISOString() ?? null,
      // private media: status only, never a public URL
      screenshots: request.screenshotMediaIds.map((id) => {
        const m = screenshots.find((s) => s.id === id);
        return { id, status: m?.status ?? "FAILED", url: null, thumbUrl: null };
      }),
    };
  }

  private metrics(raw: unknown): WorkMetrics | null {
    const parsed = workMetricsSchema.safeParse(raw);
    return parsed.success ? parsed.data : null;
  }

  /** Hero/about fields the portfolio editor owns; safe for the public page too. */
  private portfolioFields(p: CreatorWithRelations) {
    const parsed = audienceSchema.nullable().safeParse(p.audience);
    return {
      headline: p.headline,
      availability: p.availability,
      availableFrom: p.availableFrom ? p.availableFrom.toISOString().slice(0, 10) : null,
      workModes: p.workModes,
      audience: parsed.success ? parsed.data : null,
    };
  }

  /** The creator's own view (also used inside the admin detail). */
  toMe(p: CreatorWithRelations, verificationScreenshots: MediaFile[] = []): CreatorMe {
    const { percent, missingItems } = this.completion(p);
    return {
      id: p.id,
      username: p.username,
      displayName: p.displayName,
      bio: p.bio,
      city: p.city
        ? { id: p.city.id, slug: p.city.slug, name: p.city.name, state: p.city.state }
        : null,
      languages: p.languages,
      ...this.portfolioFields(p),
      gender: p.gender,
      dateOfBirth: p.dateOfBirth ? p.dateOfBirth.toISOString().slice(0, 10) : null,
      avatar: this.mediaRef(p.avatar),
      cover: this.mediaRef(p.cover),
      status: p.status,
      statusReason: p.statusReason,
      onboardingStep: p.onboardingStep,
      onboardingCompleted: Boolean(p.onboardingCompletedAt),
      verificationStatus: p.verificationStatus,
      completionPercent: percent,
      missingItems,
      totalFollowers: p.totalFollowers,
      platforms: p.platforms.map((pl) => ({
        id: pl.id,
        platform: pl.platform,
        handle: pl.handle,
        url: pl.url,
        followers: pl.followers,
        avgViews: pl.avgViews,
        isPrimary: pl.isPrimary,
      })),
      types: p.types.map((t) => ({
        id: t.creatorType.id,
        slug: t.creatorType.slug,
        name: t.creatorType.name,
      })),
      categories: p.categories.map((c) => ({
        id: c.category.id,
        slug: c.category.slug,
        name: c.category.name,
      })),
      rates: p.rates.map((r) => ({
        id: r.id,
        deliverable: r.deliverable,
        label: deliverableLabel(r.deliverable, r.customLabel),
        customLabel: r.customLabel,
        pricePaise: r.pricePaise,
        note: r.note,
        order: r.order,
      })),
      samples: p.samples.map((s) => ({
        id: s.id,
        kind: s.kind,
        media: this.mediaRef(s.media),
        thumbnail: this.mediaRef(s.thumbnail),
        url: s.url,
        title: s.title,
        brandName: s.brandName,
        platform: s.platform,
        category: s.category,
        metrics: this.metrics(s.metrics),
        publishedAt: s.publishedAt ? s.publishedAt.toISOString().slice(0, 10) : null,
        isFeatured: s.isFeatured,
        contractId: s.contractId,
        order: s.order,
      })),
      payout: p.payout
        ? {
            upiId: p.payout.upiId,
            panMasked: maskPan(this.crypto.decrypt(p.payout.panEncrypted)),
            legalName: p.payout.legalName,
            gstin: p.payout.gstin,
            updatedAt: p.payout.updatedAt.toISOString(),
          }
        : null,
      verification: this.verification(p.verificationRequests[0], verificationScreenshots),
      portfolioUrl: this.portfolioUrl(p.username),
      usernameChangeAvailableAt: this.usernameChangeAvailableAt(p),
    };
  }

  /** null = can change now. After onboarding, changes are limited to once per 30 days. */
  usernameChangeAvailableAt(
    p: Pick<CreatorWithRelations, "onboardingCompletedAt" | "usernameChangedAt">,
  ): string | null {
    if (!p.onboardingCompletedAt || !p.usernameChangedAt) return null;
    if (p.usernameChangedAt < p.onboardingCompletedAt) return null;
    const next = new Date(
      p.usernameChangedAt.getTime() + CREATOR_LIMITS.usernameChangeDays * DAY_MS,
    );
    return next.getTime() > Date.now() ? next.toISOString() : null;
  }

  /**
   * Public profile. Built field by field (allow-list) so private data — phone, email, payout,
   * date of birth, gender, statuses, ids — can never leak by adding a column.
   */
  toPublic(
    p: CreatorWithRelations,
    extras: PublicPortfolioExtras,
    viewer: PublicViewerState,
  ): PublicCreatorProfile {
    const settings = p.portfolio;
    const showClientNames = settings?.showClientNames ?? true;
    const hasContent: Record<PublicPortfolioSectionKey, boolean> = {
      about: true,
      social: p.platforms.length > 0,
      work: p.samples.length > 0,
      experience: p.experiences.length > 0,
      training: p.trainings.length > 0,
      rates: p.rates.length > 0,
      reviews: extras.reviews.length > 0,
      connections: extras.connections > 0,
    };
    // Saved order and visibility, minus sections with nothing to show.
    const sections = normalizeSections(settings?.sections)
      .filter((s) => s.visible && hasContent[s.key])
      .map((s) => s.key);

    return {
      username: p.username ?? "",
      displayName: p.displayName ?? p.username ?? "",
      bio: p.bio,
      avatarUrl: this.media.publicUrl(p.avatar),
      coverUrl: this.media.publicUrl(p.cover),
      city: p.city ? { name: p.city.name, state: p.city.state } : null,
      ...this.portfolioFields(p),
      languages: p.languages.map((code) => ({
        code,
        label: LANGUAGES.find((l) => l.code === code)?.label ?? code,
      })),
      types: p.types.map((t) => ({ slug: t.creatorType.slug, name: t.creatorType.name })),
      categories: p.categories.map((c) => ({ slug: c.category.slug, name: c.category.name })),
      platforms: p.platforms.map((pl) => ({
        platform: pl.platform,
        handle: pl.handle,
        url: pl.url,
        followers: pl.followers,
        isPrimary: pl.isPrimary,
      })),
      totalFollowers: p.totalFollowers,
      rates: p.rates.map((r) => ({
        deliverable: r.deliverable,
        label: deliverableLabel(r.deliverable, r.customLabel),
        pricePaise: r.pricePaise,
        note: r.note,
      })),
      samples: p.samples
        .filter((s) => s.kind === "LINK" || s.media?.status === "READY")
        .map((s) => ({
          kind: s.kind,
          imageUrl: s.kind === "IMAGE" ? this.media.publicUrl(s.media) : null,
          thumbUrl: s.kind === "IMAGE" ? this.media.publicUrl(s.media, "thumb") : null,
          url: s.kind === "LINK" ? s.url : null,
          title: s.title,
          platform: s.platform,
        })),
      isVerified: p.verificationStatus === "VERIFIED",
      portfolioUrl: this.portfolioUrl(p.username) ?? "",
      updatedAt: p.updatedAt.toISOString(),

      inviteId: p.id,
      sections,
      settings: {
        showFollowerCounts: settings?.showFollowerCounts ?? true,
        themeAccent: settings?.themeAccent ?? "primary",
      },
      stats: {
        totalFollowers: p.totalFollowers,
        projectsCompleted: extras.projectsCompleted,
        clients: extras.clients,
        connections: extras.connections,
        rating:
          extras.ratingAverage === null
            ? null
            : { average: extras.ratingAverage, count: extras.ratingCount },
      },
      work: p.samples
        .filter((s) => s.kind !== "IMAGE" || s.media?.status === "READY")
        .map((s) => ({
          kind: s.kind,
          title: s.title,
          brandName: showClientNames
            ? (s.brandName ??
              (s.contractId ? (extras.clientNames.get(s.contractId) ?? null) : null))
            : null,
          platform: s.platform,
          category: s.category,
          imageUrl: s.kind === "IMAGE" ? this.media.publicUrl(s.media) : null,
          thumbUrl:
            s.kind === "IMAGE"
              ? this.media.publicUrl(s.media, "thumb")
              : this.media.publicUrl(s.thumbnail, "thumb"),
          url: s.kind === "IMAGE" ? null : s.url,
          metrics: this.metrics(s.metrics),
          publishedAt: s.publishedAt ? s.publishedAt.toISOString().slice(0, 10) : null,
          isFeatured: s.isFeatured,
        })),
      experience: p.experiences.map((e) => ({
        title: e.title,
        organisation: e.organisation,
        type: e.type,
        startDate: e.startDate.toISOString().slice(0, 10),
        endDate: e.endDate ? e.endDate.toISOString().slice(0, 10) : null,
        isCurrent: e.isCurrent,
        location: e.location,
        description: e.description,
        logoUrl: this.media.publicUrl(e.logo),
      })),
      training: p.trainings.map((t) => ({
        name: t.name,
        institute: t.institute,
        year: t.year,
        credentialUrl: t.credentialUrl,
        certificateThumbUrl: this.media.publicUrl(t.certificate, "thumb"),
      })),
      rateGroups: this.rateGroups(p),
      reviews: extras.reviews.map((r) => ({
        rating: r.rating,
        text: r.text,
        clientName: r.business.businessName ?? "Client",
        clientLogoUrl: this.media.publicUrl(r.business.logo),
        clientSlug: publicBusinessSlug(r.business),
        jobTitle: r.contract.job?.title ?? "Direct offer",
        createdAt: r.createdAt.toISOString(),
      })),
      connectionsPreview: extras.connectionsPreview,
      viewer,
    };
  }

  /** Rate card grouped by the platform each deliverable belongs to, in rate-card order. */
  private rateGroups(p: CreatorWithRelations): PublicCreatorProfile["rateGroups"] {
    const platformOf = (d: string): Platform | "OTHER" => {
      if (d.startsWith("INSTA_")) return "INSTAGRAM";
      if (d.startsWith("YT_")) return "YOUTUBE";
      return "OTHER";
    };
    const labelOf = (key: Platform | "OTHER") =>
      key === "OTHER" ? "Other" : (PLATFORMS.find((pl) => pl.value === key)?.label ?? key);
    const groups = new Map<Platform | "OTHER", PublicCreatorProfile["rateGroups"][number]>();
    for (const r of p.rates) {
      const key = platformOf(r.deliverable);
      let group = groups.get(key);
      if (!group) {
        group = { platform: key, label: labelOf(key), rates: [] };
        groups.set(key, group);
      }
      group.rates.push({
        deliverable: r.deliverable,
        label: deliverableLabel(r.deliverable, r.customLabel),
        pricePaise: r.pricePaise,
        note: r.note,
      });
    }
    return [...groups.values()];
  }
}
