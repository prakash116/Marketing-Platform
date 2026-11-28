import { type MeProfiles, UserRole } from "@aurevia/shared";
import { Injectable } from "@nestjs/common";
import { type Prisma } from "@prisma/client";
import { PrismaService } from "../../infra/prisma/prisma.service";

/** Default section order for the (future) portfolio editor. */
export const DEFAULT_PORTFOLIO_SECTIONS = [
  { key: "about", visible: true },
  { key: "platforms", visible: true },
  { key: "rates", visible: true },
  { key: "samples", visible: true },
];

/** Creates the empty profile that belongs to a role, and reports which profiles a user has. */
@Injectable()
export class RoleProfilesService {
  constructor(private readonly prisma: PrismaService) {}

  /** Idempotent: safe to call when the profile already exists. */
  async ensureProfile(tx: Prisma.TransactionClient, userId: string, role: UserRole): Promise<void> {
    if (role === UserRole.CREATOR) {
      const profile = await tx.creatorProfile.upsert({
        where: { userId },
        create: { userId },
        update: {},
      });
      await tx.portfolioSettings.upsert({
        where: { creatorId: profile.id },
        create: { creatorId: profile.id, sections: DEFAULT_PORTFOLIO_SECTIONS },
        update: {},
      });
    } else if (role === UserRole.BUSINESS) {
      await tx.businessProfile.upsert({ where: { userId }, create: { userId }, update: {} });
    }
  }

  async load(userId: string): Promise<MeProfiles> {
    const [creator, business] = await Promise.all([
      this.prisma.creatorProfile.findUnique({
        where: { userId },
        select: { id: true, username: true, onboardingStep: true, status: true },
      }),
      this.prisma.businessProfile.findUnique({ where: { userId }, select: { id: true } }),
    ]);
    return { creator, business };
  }
}
