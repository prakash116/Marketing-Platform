import { type MeProfiles, type UserRole } from "@aurevia/shared";
import { Injectable } from "@nestjs/common";
import { type Prisma } from "@prisma/client";
import { PrismaService } from "../../infra/prisma/prisma.service";

/** Creates the empty profile that belongs to a role, and reports which profiles a user has. */
@Injectable()
export class RoleProfilesService {
  constructor(private readonly prisma: PrismaService) {}

  async ensureProfile(
    _tx: Prisma.TransactionClient,
    _userId: string,
    _role: UserRole,
  ): Promise<void> {
    // Profiles are added with the Creator module (Part B).
  }

  async load(_userId: string): Promise<MeProfiles> {
    return { creator: null, business: null };
  }
}
