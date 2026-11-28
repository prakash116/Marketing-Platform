import { JwtService } from "@nestjs/jwt";
import { type ConfigService } from "../../config/config.service";
import { sha256Hex } from "../../common/utils/crypto";
import { type PrismaService } from "../../infra/prisma/prisma.service";
import { type AuditService } from "../audit/audit.service";
import { TokenService } from "./token.service";

interface Row {
  id: string;
  userId: string;
  tokenHash: string;
  expiresAt: Date;
  revokedAt: Date | null;
  replacedById: string | null;
}

/** Minimal in-memory stand-in for the refreshToken table. */
function fakePrisma() {
  const rows: Row[] = [];
  const user = {
    id: "u1",
    roles: ["CREATOR"],
    activeRole: "CREATOR",
    status: "ACTIVE",
    deletedAt: null,
  };
  const matches = (r: Row, where: Partial<Row>) =>
    Object.entries(where).every(([k, v]) => r[k as keyof Row] === v);
  return {
    rows,
    user,
    refreshToken: {
      create: async ({ data }: { data: Omit<Row, "id" | "revokedAt" | "replacedById"> }) => {
        const row = { ...data, id: `s${rows.length + 1}`, revokedAt: null, replacedById: null };
        rows.push(row);
        return row;
      },
      findUnique: async ({ where }: { where: { tokenHash: string } }) => {
        const row = rows.find((r) => r.tokenHash === where.tokenHash);
        return row ? { ...row, user } : null;
      },
      updateMany: async ({ where, data }: { where: Partial<Row>; data: Partial<Row> }) => {
        const hit = rows.filter((r) => matches(r, where));
        hit.forEach((r) => Object.assign(r, data));
        return { count: hit.length };
      },
    },
  };
}

describe("TokenService", () => {
  const env: Record<string, string> = { JWT_ACCESS_TTL: "15m", JWT_REFRESH_TTL: "30d" };
  const config = { get: (k: string) => env[k] } as unknown as ConfigService;
  const jwt = new JwtService({ secret: "test-secret" });
  const meta = { ip: "127.0.0.1", userAgent: "jest" };

  function setup() {
    const prisma = fakePrisma();
    const audit = { log: jest.fn() };
    const service = new TokenService(
      jwt,
      prisma as unknown as PrismaService,
      audit as unknown as AuditService,
      config,
    );
    return { prisma, audit, service };
  }

  it("issues a JWT with roles/activeRole/sid and stores only the refresh token hash", async () => {
    const { prisma, service } = setup();
    const tokens = await service.issue(prisma.user as never, meta);
    expect(prisma.rows).toHaveLength(1);
    expect(prisma.rows[0]!.tokenHash).toBe(sha256Hex(tokens.refreshToken));
    expect(prisma.rows[0]!.tokenHash).not.toContain(tokens.refreshToken);
    const claims = await jwt.verifyAsync<{ sub: string; roles: string[]; sid: string }>(
      tokens.accessToken,
    );
    expect(claims).toMatchObject({
      sub: "u1",
      roles: ["CREATOR"],
      activeRole: "CREATOR",
      sid: "s1",
    });
    expect(tokens.accessTokenExpiresIn).toBe(900);
  });

  it("rotates: the old refresh token is revoked and a new one works", async () => {
    const { prisma, service } = setup();
    const first = await service.issue(prisma.user as never, meta);
    const second = await service.rotate(first.refreshToken, meta);
    expect(second.refreshToken).not.toBe(first.refreshToken);
    expect(prisma.rows[0]!.revokedAt).toBeInstanceOf(Date);
    expect(prisma.rows[1]!.revokedAt).toBeNull();
  });

  it("detects reuse of a rotated token and revokes every session", async () => {
    const { prisma, audit, service } = setup();
    const first = await service.issue(prisma.user as never, meta);
    const second = await service.rotate(first.refreshToken, meta);

    await expect(service.rotate(first.refreshToken, meta)).rejects.toMatchObject({
      response: { code: "REFRESH_TOKEN_REUSED" },
    });
    expect(prisma.rows.every((r) => r.revokedAt !== null)).toBe(true);
    expect(audit.log).toHaveBeenCalledWith(
      expect.objectContaining({ action: "auth.refresh_token_reused" }),
    );
    // The legit latest token is now dead too (revoked, so simply invalid).
    await expect(service.rotate(second.refreshToken, meta)).rejects.toMatchObject({
      response: { code: "REFRESH_TOKEN_INVALID" },
    });
  });

  it("a token revoked by logout is just invalid and leaves other sessions alone", async () => {
    const { prisma, service } = setup();
    const phone = await service.issue(prisma.user as never, meta);
    const laptop = await service.issue(prisma.user as never, meta);
    await service.revoke("s1", "u1");
    await expect(service.rotate(phone.refreshToken, meta)).rejects.toMatchObject({
      response: { code: "REFRESH_TOKEN_INVALID" },
    });
    await expect(service.rotate(laptop.refreshToken, meta)).resolves.toHaveProperty("accessToken");
  });

  it("rejects unknown and expired tokens", async () => {
    const { prisma, service } = setup();
    await expect(service.rotate("nope".repeat(10), meta)).rejects.toMatchObject({
      response: { code: "REFRESH_TOKEN_INVALID" },
    });
    const tokens = await service.issue(prisma.user as never, meta);
    prisma.rows[0]!.expiresAt = new Date(Date.now() - 1000);
    await expect(service.rotate(tokens.refreshToken, meta)).rejects.toMatchObject({
      response: { code: "REFRESH_TOKEN_INVALID" },
    });
  });
});
