import {
  ContractStatus,
  ErrorCode,
  NotificationType,
  OFFER_LIMITS,
  OFFER_TAB_STATUSES,
  OFFER_TABS,
  OfferStatus,
  type CreateOfferInput,
  type CursorMeta,
  type OfferCounts,
  type OfferListQuery,
  type OfferView,
} from "@aurevia/shared";
import { HttpStatus, Injectable } from "@nestjs/common";
import { type Prisma } from "@prisma/client";
import { AppException } from "../../common/exceptions/app.exception";
import { Paginated, paginateCursor, toPrismaCursor } from "../../common/utils/pagination";
import { CacheKeys } from "../../common/cache-keys";
import { PrismaService } from "../../infra/prisma/prisma.service";
import { RedisService } from "../../infra/redis/redis.service";
import { MediaService } from "../media/media.service";
import { NotificationsService } from "../notifications/notifications.service";

const offerInclude = {
  creator: {
    select: {
      id: true,
      userId: true,
      username: true,
      displayName: true,
      verificationStatus: true,
      avatar: true,
    },
  },
  business: {
    select: {
      id: true,
      userId: true,
      businessName: true,
      slug: true,
      logo: { select: { status: true, isPrivate: true, variants: true } },
    },
  },
  contract: { select: { id: true } },
} satisfies Prisma.OfferInclude;

type OfferWithRelations = Prisma.OfferGetPayload<{ include: typeof offerInclude }>;

/** status / tab filter. A lapsed PENDING offer (sweep not run yet) belongs to "closed". */
function listWhere(
  query: Pick<OfferListQuery, "status" | "tab">,
  now = new Date(),
): Prisma.OfferWhereInput {
  if (query.status) return { status: query.status };
  if (!query.tab) return {};
  if (query.tab === "pending") return { status: OfferStatus.PENDING, expiresAt: { gt: now } };
  if (query.tab === "closed")
    return {
      OR: [
        { status: { in: OFFER_TAB_STATUSES.closed } },
        { status: OfferStatus.PENDING, expiresAt: { lte: now } },
      ],
    };
  return { status: { in: OFFER_TAB_STATUSES[query.tab] } };
}

const offerNotFound = () =>
  new AppException(HttpStatus.NOT_FOUND, ErrorCode.NOT_FOUND, "Offer not found");

@Injectable()
export class OffersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly media: MediaService,
    private readonly notifications: NotificationsService,
    private readonly redis: RedisService,
  ) {}

  /** The business dashboard caches offer counts; drop it after offer writes. */
  private bustDashboard(businessId: string): void {
    void this.redis.cacheDel(CacheKeys.businessDashboard(businessId));
  }

  private async businessOf(userId: string) {
    const profile = await this.prisma.businessProfile.findFirst({
      where: { userId, deletedAt: null },
      select: { id: true, businessName: true },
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

  private async creatorOf(userId: string) {
    const profile = await this.prisma.creatorProfile.findUnique({
      where: { userId },
      select: { id: true },
    });
    if (!profile) {
      throw new AppException(
        HttpStatus.NOT_FOUND,
        ErrorCode.PROFILE_NOT_FOUND,
        "Creator profile not found",
      );
    }
    return profile;
  }

  // ------------------------------------------------------------------ business side

  async create(businessUserId: string, input: CreateOfferInput): Promise<OfferView> {
    const business = await this.businessOf(businessUserId);
    const creator = await this.prisma.creatorProfile.findFirst({
      where: { id: input.creatorId, status: "ACTIVE", user: { deletedAt: null } },
      select: { id: true, userId: true },
    });
    if (!creator) {
      throw new AppException(HttpStatus.NOT_FOUND, ErrorCode.NOT_FOUND, "Creator not found");
    }
    if (input.deliverBy.getTime() <= Date.now()) {
      throw new AppException(
        HttpStatus.UNPROCESSABLE_ENTITY,
        ErrorCode.VALIDATION_ERROR,
        "deliverBy must be in the future",
      );
    }

    const offer = await this.prisma.$transaction(async (tx) => {
      const created = await tx.offer.create({
        data: {
          businessId: business.id,
          creatorId: creator.id,
          title: input.title,
          brief: input.brief,
          deliverables: input.deliverables,
          amountPaise: input.amountPaise,
          deliverBy: input.deliverBy,
          message: input.message ?? null,
          expiresAt: new Date(Date.now() + OFFER_LIMITS.expiryDays * 24 * 60 * 60 * 1000),
        },
        include: offerInclude,
      });
      await this.ensurePairConversation(tx, creator.id, business.id);
      return created;
    });

    await this.notifications.notify({
      userId: creator.userId,
      type: NotificationType.OFFER_RECEIVED,
      title: "You've received a direct offer",
      body: `${business.businessName ?? "A business"} — "${input.title}"`,
      link: "/creator/jobs/offers",
    });
    this.bustDashboard(business.id);
    return this.toView(offer);
  }

  async listForBusiness(
    businessUserId: string,
    query: OfferListQuery,
  ): Promise<Paginated<OfferView, CursorMeta>> {
    const business = await this.businessOf(businessUserId);
    const rows = await this.prisma.offer.findMany({
      where: { businessId: business.id, ...listWhere(query) },
      include: offerInclude,
      orderBy: { createdAt: "desc" },
      ...toPrismaCursor(query),
    });
    const page = paginateCursor(rows, query);
    return new Paginated(
      page.items.map((o) => this.toView(o)),
      page.meta,
    );
  }

  async countsForBusiness(businessUserId: string): Promise<OfferCounts> {
    const business = await this.businessOf(businessUserId);
    return this.counts({ businessId: business.id });
  }

  /** One count per tab, using the same filters as the list. */
  private async counts(owner: Prisma.OfferWhereInput): Promise<OfferCounts> {
    const now = new Date();
    const values = await Promise.all(
      OFFER_TABS.map((tab) =>
        this.prisma.offer.count({ where: { ...owner, ...listWhere({ tab }, now) } }),
      ),
    );
    return Object.fromEntries(OFFER_TABS.map((tab, i) => [tab, values[i]])) as OfferCounts;
  }

  async withdraw(businessUserId: string, offerId: string): Promise<OfferView> {
    const business = await this.businessOf(businessUserId);
    const offer = await this.prisma.offer.findFirst({
      where: { id: offerId, businessId: business.id },
      include: offerInclude,
    });
    if (!offer) throw offerNotFound();
    this.assertPending(offer);
    const updated = await this.prisma.offer.update({
      where: { id: offerId },
      data: { status: OfferStatus.WITHDRAWN, respondedAt: new Date() },
      include: offerInclude,
    });
    this.bustDashboard(business.id);
    return this.toView(updated);
  }

  // ------------------------------------------------------------------ creator side

  async listForCreator(
    creatorUserId: string,
    query: OfferListQuery,
  ): Promise<Paginated<OfferView, CursorMeta>> {
    const creator = await this.creatorOf(creatorUserId);
    const rows = await this.prisma.offer.findMany({
      where: { creatorId: creator.id, ...listWhere(query) },
      include: offerInclude,
      orderBy: { createdAt: "desc" },
      ...toPrismaCursor(query),
    });
    const page = paginateCursor(rows, query);
    return new Paginated(
      page.items.map((o) => this.toView(o)),
      page.meta,
    );
  }

  async countsForCreator(creatorUserId: string): Promise<OfferCounts> {
    const creator = await this.creatorOf(creatorUserId);
    return this.counts({ creatorId: creator.id });
  }

  async accept(creatorUserId: string, offerId: string): Promise<OfferView> {
    const creator = await this.creatorOf(creatorUserId);
    const offer = await this.prisma.offer.findFirst({
      where: { id: offerId, creatorId: creator.id },
      include: offerInclude,
    });
    if (!offer) throw offerNotFound();
    this.assertPending(offer);

    const accepted = await this.prisma.$transaction(async (tx) => {
      const contract = await tx.contract.create({
        data: {
          offerId: offer.id,
          creatorId: offer.creatorId,
          businessId: offer.businessId,
          agreedPaise: offer.amountPaise,
          deliverBy: offer.deliverBy,
          status: ContractStatus.AWAITING_PAYMENT,
        },
      });
      const updated = await tx.offer.update({
        where: { id: offer.id },
        data: { status: OfferStatus.ACCEPTED, respondedAt: new Date() },
        include: offerInclude,
      });
      await this.ensurePairConversation(tx, offer.creatorId, offer.businessId, contract.id);
      return updated;
    });

    await this.notifications.notify({
      userId: offer.business.userId,
      type: NotificationType.OFFER_ACCEPTED,
      title: "Your offer was accepted!",
      body: `"${offer.title}" — submit the payment so work can start.`,
      link: `/business/contracts/${accepted.contract?.id ?? ""}`,
    });
    this.bustDashboard(offer.businessId);
    return this.toView(accepted);
  }

  async decline(creatorUserId: string, offerId: string): Promise<OfferView> {
    const creator = await this.creatorOf(creatorUserId);
    const offer = await this.prisma.offer.findFirst({
      where: { id: offerId, creatorId: creator.id },
      include: offerInclude,
    });
    if (!offer) throw offerNotFound();
    this.assertPending(offer);
    const updated = await this.prisma.offer.update({
      where: { id: offerId },
      data: { status: OfferStatus.DECLINED, respondedAt: new Date() },
      include: offerInclude,
    });
    await this.notifications.notify({
      userId: offer.business.userId,
      type: NotificationType.OFFER_DECLINED,
      title: "Offer declined",
      body: `"${offer.title}" was declined by the creator.`,
      link: "/business/offers",
    });
    this.bustDashboard(offer.businessId);
    return this.toView(updated);
  }

  // ------------------------------------------------------------------ shared bits

  /** Expire a stale PENDING offer on read, so views never show an expired offer as open. */
  private assertPending(offer: OfferWithRelations): void {
    if (offer.status === OfferStatus.PENDING && offer.expiresAt.getTime() <= Date.now()) {
      // The sweep will persist EXPIRED shortly; refuse the action now either way.
      throw new AppException(HttpStatus.CONFLICT, ErrorCode.CONFLICT, "This offer has expired");
    }
    if (offer.status !== OfferStatus.PENDING) {
      throw new AppException(
        HttpStatus.CONFLICT,
        ErrorCode.CONFLICT,
        "Only a pending offer can change",
      );
    }
  }

  /** One conversation per business↔creator pair outside jobs (jobId null). */
  private async ensurePairConversation(
    tx: Prisma.TransactionClient,
    creatorId: string,
    businessId: string,
    contractId?: string,
  ): Promise<void> {
    const existing = await tx.conversation.findFirst({
      where: { creatorId, businessId, jobId: null },
    });
    if (existing) {
      if (contractId && !existing.contractId) {
        await tx.conversation.update({ where: { id: existing.id }, data: { contractId } });
      }
      return;
    }
    await tx.conversation.create({ data: { creatorId, businessId, contractId } });
  }

  private toView(o: OfferWithRelations): OfferView {
    return {
      id: o.id,
      title: o.title,
      brief: o.brief,
      deliverables: o.deliverables,
      amountPaise: o.amountPaise,
      deliverBy: o.deliverBy.toISOString(),
      message: o.message,
      // Shown as expired as soon as it lapses, before the sweep persists it.
      status:
        o.status === OfferStatus.PENDING && o.expiresAt.getTime() <= Date.now()
          ? OfferStatus.EXPIRED
          : o.status,
      expiresAt: o.expiresAt.toISOString(),
      respondedAt: o.respondedAt ? o.respondedAt.toISOString() : null,
      createdAt: o.createdAt.toISOString(),
      contractId: o.contract?.id ?? null,
      creator: {
        id: o.creator.id,
        username: o.creator.username,
        displayName: o.creator.displayName,
        avatarUrl: this.media.publicUrl(o.creator.avatar),
        isVerified: o.creator.verificationStatus === "VERIFIED",
      },
      business: {
        id: o.business.id,
        name: o.business.businessName,
        logoUrl: this.media.publicUrl(o.business.logo),
        slug: o.business.slug,
      },
    };
  }
}
