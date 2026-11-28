import { Injectable, Logger } from "@nestjs/common";
import { type Prisma } from "@prisma/client";
import { PrismaService } from "../../infra/prisma/prisma.service";

export interface AuditEntry {
  actorId: string | null;
  /** Dotted verb, e.g. `auth.login`, `creator.verification.approved`. */
  action: string;
  entity: string;
  entityId?: string | null;
  data?: Prisma.InputJsonValue;
  ip?: string | null;
}

/** Append-only audit trail. Never throws: a failed audit write must not fail the request. */
@Injectable()
export class AuditService {
  private readonly logger = new Logger(AuditService.name);

  constructor(private readonly prisma: PrismaService) {}

  async log(entry: AuditEntry, tx?: Prisma.TransactionClient): Promise<void> {
    try {
      await (tx ?? this.prisma).auditLog.create({
        data: {
          actorId: entry.actorId,
          action: entry.action,
          entity: entry.entity,
          entityId: entry.entityId ?? null,
          data: entry.data,
          ip: entry.ip ?? null,
        },
      });
    } catch (err) {
      if (tx) throw err;
      this.logger.error({ err, action: entry.action }, "Failed to write audit log");
    }
  }
}
