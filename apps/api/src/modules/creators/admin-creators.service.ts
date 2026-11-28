import {
  type AdminCreatorDetail,
  type AdminCreatorListItem,
  type AdminCreatorListQuery,
  ErrorCode,
} from "@aurevia/shared";
import { HttpStatus, Injectable, Logger } from "@nestjs/common";
import { type Prisma } from "@prisma/client";
import { AppException } from "../../common/exceptions/app.exception";
import { type Paginated, paginatePage, toPrismaPage } from "../../common/utils/pagination";
import { type RequestMeta } from "../../common/utils/request-meta";
import { PrismaService } from "../../infra/prisma/prisma.service";
import { AuditService } from "../audit/audit.service";
import { MediaService } from "../media/media.service";
import { creatorInclude } from "./creator.include";
import { CreatorSerializer } from "./creator.serializer";
import { CreatorsService } from "./creators.service";

const listInclude = {
  user: { select: { phone: true } },
  avatar: true,
  city: true,
} satisfies Prisma.CreatorProfileInclude;

@Injectable()
export class AdminCreatorsService {
  private readonly logger = new Logger(AdminCreatorsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly creators: CreatorsService,
    private readonly serializer: CreatorSerializer,
    private readonly media: MediaService,
    private readonly audit: AuditService,
  ) {}

  /** Pending verifications first (enum order), then newest. */
  async list(query: AdminCreatorListQuery): Promise<Paginated<AdminCreatorListItem>> {
    const q = query.q?.trim();
    const where: Prisma.CreatorProfileWhereInput = {
      status: query.status,
      verificationStatus: query.verification,
      ...(q && {
        OR: [
          { displayName: { contains: q, mode: "insensitive" } },
          { username: { contains: q.toLowerCase() } },
          { user: { phone: { contains: q.replace(/\s+/g, "") } } },
        ],
      }),
    };
    const [total, rows] = await this.prisma.$transaction([
      this.prisma.creatorProfile.count({ where }),
      this.prisma.creatorProfile.findMany({
        where,
        include: listInclude,
        orderBy: [{ verificationStatus: "asc" }, { createdAt: "desc" }],
        ...toPrismaPage(query),
      }),
    ]);
    return paginatePage(
      rows.map((r) => this.listItem(r)),
      total,
      query,
    );
  }

  async detail(id: string): Promise<AdminCreatorDetail> {
    const profile = await this.prisma.creatorProfile.findUnique({
      where: { id },
      include: { ...creatorInclude, ...listInclude },
    });
    if (!profile)
      throw new AppException(
        HttpStatus.NOT_FOUND,
        ErrorCode.PROFILE_NOT_FOUND,
        "Creator not found",
      );

    const requests = await this.prisma.verificationRequest.findMany({
      where: { creatorId: id },
      orderBy: { createdAt: "desc" },
      include: { reviewedBy: { select: { name: true, phone: true } } },
    });
    const mediaIds = requests.flatMap((r) => r.screenshotMediaIds);
    const screenshots = mediaIds.length
      ? await this.prisma.mediaFile.findMany({ where: { id: { in: mediaIds } } })
      : [];

    return {
      ...this.listItem(profile),
      profile: this.serializer.toMe(profile, screenshots),
      verificationRequests: await Promise.all(
        requests.map(async (r) => {
          const files = r.screenshotMediaIds
            .map((mid) => screenshots.find((s) => s.id === mid))
            .filter((m): m is NonNullable<typeof m> => Boolean(m));
          return {
            ...this.serializer.verification(r, screenshots)!,
            // short-lived signed URLs: verification images are never public
            screenshotUrls: await Promise.all(files.map((m) => this.media.signedUrl(m))),
            reviewedBy: r.reviewedBy ? (r.reviewedBy.name ?? r.reviewedBy.phone) : null,
          };
        }),
      ),
    };
  }

  async review(
    adminId: string,
    creatorId: string,
    action: "APPROVE" | "REJECT",
    reason: string | null | undefined,
    meta: RequestMeta,
  ): Promise<AdminCreatorDetail> {
    await this.prisma.$transaction(async (tx) => {
      const request = await tx.verificationRequest.findFirst({
        where: { creatorId, status: "PENDING" },
        orderBy: { createdAt: "desc" },
      });
      if (!request) {
        throw new AppException(
          HttpStatus.CONFLICT,
          ErrorCode.NO_PENDING_VERIFICATION,
          "No pending verification request",
        );
      }
      const approved = action === "APPROVE";
      await tx.verificationRequest.update({
        where: { id: request.id },
        data: {
          status: approved ? "APPROVED" : "REJECTED",
          reviewedById: adminId,
          reviewReason: reason ?? null,
          reviewedAt: new Date(),
        },
      });
      await tx.creatorProfile.update({
        where: { id: creatorId },
        data: { verificationStatus: approved ? "VERIFIED" : "REJECTED" },
      });
      await this.audit.log(
        {
          actorId: adminId,
          action: approved ? "creator.verification_approved" : "creator.verification_rejected",
          entity: "CreatorProfile",
          entityId: creatorId,
          data: { requestId: request.id, reason: reason ?? null },
          ip: meta.ip,
        },
        tx,
      );
    });
    // TODO(notifications): email + in-app notification to the creator about the decision.
    this.logger.log(`Creator ${creatorId} verification ${action} by ${adminId}`);
    await this.creators.refresh(creatorId);
    return this.detail(creatorId);
  }

  async setStatus(
    adminId: string,
    creatorId: string,
    status: "ACTIVE" | "SUSPENDED",
    reason: string,
    meta: RequestMeta,
  ): Promise<AdminCreatorDetail> {
    const existing = await this.prisma.creatorProfile.findUnique({ where: { id: creatorId } });
    if (!existing)
      throw new AppException(
        HttpStatus.NOT_FOUND,
        ErrorCode.PROFILE_NOT_FOUND,
        "Creator not found",
      );
    // "Activate" lifts a suspension; refresh() then decides DRAFT vs ACTIVE from completeness.
    await this.prisma.creatorProfile.update({
      where: { id: creatorId },
      data: { status: status === "SUSPENDED" ? "SUSPENDED" : "DRAFT", statusReason: reason },
    });
    await this.audit.log({
      actorId: adminId,
      action: status === "SUSPENDED" ? "creator.suspended" : "creator.activated",
      entity: "CreatorProfile",
      entityId: creatorId,
      data: { from: existing.status, reason },
      ip: meta.ip,
    });
    await this.creators.refresh(creatorId);
    return this.detail(creatorId);
  }

  private listItem(
    r: Prisma.CreatorProfileGetPayload<{ include: typeof listInclude }>,
  ): AdminCreatorListItem {
    return {
      id: r.id,
      userId: r.userId,
      username: r.username,
      displayName: r.displayName,
      phone: r.user.phone,
      avatarUrl: this.media.publicUrl(r.avatar),
      city: r.city?.name ?? null,
      totalFollowers: r.totalFollowers,
      verificationStatus: r.verificationStatus,
      status: r.status,
      completionPercent: r.completionPercent,
      createdAt: r.createdAt.toISOString(),
    };
  }
}
