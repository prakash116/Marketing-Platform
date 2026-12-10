import {
  ErrorCode,
  type MeResponse,
  OTP_RESEND_SECONDS,
  OTP_TTL_SECONDS,
  type RoleChangeResponse,
  SELF_ASSIGNABLE_ROLES,
  type SendOtpResponse,
  type UserRole,
  type VerifyOtpResponse,
} from "@aurevia/shared";
import { HttpStatus, Injectable } from "@nestjs/common";
import { type User } from "@prisma/client";
import { AppException } from "../../common/exceptions/app.exception";
import { type RequestMeta } from "../../common/utils/request-meta";
import { PrismaService } from "../../infra/prisma/prisma.service";
import { type AuthUser } from "../../common/decorators";
import { AuditService } from "../audit/audit.service";
import { OtpService } from "./otp/otp.service";
import { RoleProfilesService } from "./role-profiles.service";
import { TokenService } from "./token.service";

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly otp: OtpService,
    private readonly tokens: TokenService,
    private readonly profiles: RoleProfilesService,
    private readonly audit: AuditService,
  ) {}

  async sendOtp(phone: string, meta: RequestMeta): Promise<SendOtpResponse> {
    await this.otp.send(phone, meta.ip);
    return { resendInSeconds: OTP_RESEND_SECONDS, expiresInSeconds: OTP_TTL_SECONDS };
  }

  /** Check the code, create the user on first login, start a session. */
  async verifyOtp(phone: string, code: string, meta: RequestMeta): Promise<VerifyOtpResponse> {
    await this.otp.verify(phone, code);

    let user = await this.prisma.user.findUnique({ where: { phone } });
    const isNewUser = !user;
    user ??= await this.prisma.user.create({ data: { phone } });
    this.tokens.assertCanLogin(user);

    user = await this.prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });
    const tokens = await this.tokens.issue(user, meta);
    await this.audit.log({
      actorId: user.id,
      action: "auth.login",
      entity: "User",
      entityId: user.id,
      data: { isNewUser, provider: this.otp.providerName },
      ip: meta.ip,
    });
    return { ...tokens, user: await this.toMe(user), isNewUser };
  }

  refresh(refreshToken: string, meta: RequestMeta) {
    return this.tokens.rotate(refreshToken, meta);
  }

  async logout(user: AuthUser, meta: RequestMeta): Promise<{ loggedOut: true }> {
    await this.tokens.revoke(user.sid, user.id);
    await this.audit.log({
      actorId: user.id,
      action: "auth.logout",
      entity: "User",
      entityId: user.id,
      data: { sessionId: user.sid },
      ip: meta.ip,
    });
    return { loggedOut: true };
  }

  async logoutAll(user: AuthUser, meta: RequestMeta): Promise<{ loggedOut: true }> {
    await this.tokens.revokeAll(user.id);
    await this.audit.log({
      actorId: user.id,
      action: "auth.logout_all",
      entity: "User",
      entityId: user.id,
      ip: meta.ip,
    });
    return { loggedOut: true };
  }

  async me(userId: string): Promise<MeResponse> {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user || user.deletedAt) {
      throw new AppException(HttpStatus.UNAUTHORIZED, ErrorCode.UNAUTHORIZED, "User not found");
    }
    return this.toMe(user);
  }

  /** Give the user CREATOR or BUSINESS, create the matching profile, and switch to it. */
  async addRole(current: AuthUser, role: UserRole, meta: RequestMeta): Promise<RoleChangeResponse> {
    if (!(SELF_ASSIGNABLE_ROLES as readonly string[]).includes(role)) {
      throw new AppException(
        HttpStatus.FORBIDDEN,
        ErrorCode.FORBIDDEN,
        "This role cannot be requested",
      );
    }

    const user = await this.prisma.$transaction(async (tx) => {
      const existing = await tx.user.findUniqueOrThrow({ where: { id: current.id } });
      const added = !existing.roles.includes(role);
      await this.profiles.ensureProfile(tx, existing.id, role);
      const user = await tx.user.update({
        where: { id: existing.id },
        data: { roles: added ? { push: role } : undefined, activeRole: role },
      });
      if (added) {
        await this.audit.log(
          {
            actorId: user.id,
            action: "auth.role_added",
            entity: "User",
            entityId: user.id,
            data: { role },
            ip: meta.ip,
          },
          tx,
        );
      }
      return user;
    });

    return this.roleChangeResponse(user, current.sid);
  }

  async setActiveRole(
    current: AuthUser,
    role: UserRole,
    meta: RequestMeta,
  ): Promise<RoleChangeResponse> {
    const existing = await this.prisma.user.findUniqueOrThrow({ where: { id: current.id } });
    if (!existing.roles.includes(role)) {
      throw new AppException(
        HttpStatus.FORBIDDEN,
        ErrorCode.ROLE_NOT_ASSIGNED,
        "You do not have this role",
      );
    }
    const user = await this.prisma.user.update({
      where: { id: existing.id },
      data: { activeRole: role },
    });
    await this.audit.log({
      actorId: user.id,
      action: "auth.role_switched",
      entity: "User",
      entityId: user.id,
      data: { from: existing.activeRole, to: role },
      ip: meta.ip,
    });
    return this.roleChangeResponse(user, current.sid);
  }

  private async roleChangeResponse(user: User, sid: string): Promise<RoleChangeResponse> {
    return {
      accessToken: await this.tokens.signAccessToken(user, sid),
      accessTokenExpiresIn: this.tokens.accessTtlSeconds,
      user: await this.toMe(user),
    };
  }

  private async toMe(user: User): Promise<MeResponse> {
    return {
      id: user.id,
      phone: user.phone,
      email: user.email,
      name: user.name,
      status: user.status,
      roles: user.roles,
      activeRole: user.activeRole ?? null,
      profiles: await this.profiles.load(user.id),
      createdAt: user.createdAt.toISOString(),
    };
  }
}
