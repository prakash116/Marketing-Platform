import { type AccessTokenClaims, type AuthTokens, ErrorCode } from "@aurevia/shared";
import { HttpStatus, Injectable } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { type User } from "@prisma/client";
import { ConfigService } from "../../config/config.service";
import { AppException } from "../../common/exceptions/app.exception";
import { randomToken, sha256Hex } from "../../common/utils/crypto";
import { durationToSeconds } from "../../common/utils/duration";
import { type RequestMeta } from "../../common/utils/request-meta";
import { PrismaService } from "../../infra/prisma/prisma.service";
import { AuditService } from "../audit/audit.service";

type TokenUser = Pick<User, "id" | "roles" | "activeRole" | "status" | "deletedAt">;

/**
 * Access tokens: short-lived JWTs (`sub`, `roles`, `activeRole`, `sid`).
 * Refresh tokens: 64 random bytes, stored only as SHA-256, rotated on every use. Presenting an
 * already-rotated token is treated as theft: every session of that user is revoked.
 */
@Injectable()
export class TokenService {
  readonly accessTtlSeconds: number;
  private readonly refreshTtlSeconds: number;

  constructor(
    private readonly jwt: JwtService,
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    config: ConfigService,
  ) {
    this.accessTtlSeconds = durationToSeconds(config.get("JWT_ACCESS_TTL"));
    this.refreshTtlSeconds = durationToSeconds(config.get("JWT_REFRESH_TTL"));
  }

  signAccessToken(user: Pick<User, "id" | "roles" | "activeRole">, sid: string): Promise<string> {
    const claims: AccessTokenClaims = {
      sub: user.id,
      roles: user.roles,
      activeRole: user.activeRole ?? null,
      sid,
    };
    return this.jwt.signAsync(claims, { expiresIn: this.accessTtlSeconds });
  }

  /** Start a new session (login). */
  async issue(user: TokenUser, meta: RequestMeta): Promise<AuthTokens> {
    return (await this.createSession(user, meta)).tokens;
  }

  /** Exchange a refresh token for a new pair. The old refresh token stops working. */
  async rotate(refreshToken: string, meta: RequestMeta): Promise<AuthTokens> {
    const existing = await this.prisma.refreshToken.findUnique({
      where: { tokenHash: sha256Hex(refreshToken) },
      include: { user: true },
    });
    if (!existing) throw this.invalid();
    if (existing.revokedAt && !existing.replacedById) throw this.invalid(); // logged out
    if (existing.revokedAt) throw await this.reuseDetected(existing.userId, existing.id, meta);
    if (existing.expiresAt.getTime() <= Date.now()) throw this.invalid();
    this.assertCanLogin(existing.user);

    // Create the successor first, then retire the old token only if nobody else did meanwhile:
    // revokedAt + replacedById are set in one conditional update, so a concurrent refresh with
    // the same token always lands in the reuse branch.
    const next = await this.createSession(existing.user, meta);
    const { count } = await this.prisma.refreshToken.updateMany({
      where: { id: existing.id, revokedAt: null },
      data: { revokedAt: new Date(), replacedById: next.sessionId },
    });
    if (count === 0) throw await this.reuseDetected(existing.userId, existing.id, meta);
    return next.tokens;
  }

  private async createSession(
    user: TokenUser,
    meta: RequestMeta,
  ): Promise<{ sessionId: string; tokens: AuthTokens }> {
    const refreshToken = randomToken(64);
    const expiresAt = new Date(Date.now() + this.refreshTtlSeconds * 1000);
    const session = await this.prisma.refreshToken.create({
      data: {
        userId: user.id,
        tokenHash: sha256Hex(refreshToken),
        userAgent: meta.userAgent,
        ip: meta.ip,
        expiresAt,
      },
    });
    return {
      sessionId: session.id,
      tokens: {
        accessToken: await this.signAccessToken(user, session.id),
        accessTokenExpiresIn: this.accessTtlSeconds,
        refreshToken,
        refreshTokenExpiresAt: expiresAt.toISOString(),
      },
    };
  }

  /** A rotated token came back: assume it was stolen and end every session of the user. */
  private async reuseDetected(userId: string, sessionId: string, meta: RequestMeta) {
    await this.revokeAll(userId);
    await this.audit.log({
      actorId: userId,
      action: "auth.refresh_token_reused",
      entity: "User",
      entityId: userId,
      data: { sessionId },
      ip: meta.ip,
    });
    return new AppException(
      HttpStatus.UNAUTHORIZED,
      ErrorCode.REFRESH_TOKEN_REUSED,
      "This session is no longer valid. Please log in again.",
    );
  }

  async revoke(sessionId: string, userId: string): Promise<void> {
    await this.prisma.refreshToken.updateMany({
      where: { id: sessionId, userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  async revokeAll(userId: string): Promise<void> {
    await this.prisma.refreshToken.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  assertCanLogin(user: Pick<User, "status" | "deletedAt">): void {
    if (user.deletedAt || user.status !== "ACTIVE") {
      throw new AppException(
        HttpStatus.FORBIDDEN,
        ErrorCode.ACCOUNT_SUSPENDED,
        "This account is not active. Contact support.",
      );
    }
  }

  private invalid(): AppException {
    return new AppException(
      HttpStatus.UNAUTHORIZED,
      ErrorCode.REFRESH_TOKEN_INVALID,
      "Invalid or expired refresh token",
    );
  }
}
