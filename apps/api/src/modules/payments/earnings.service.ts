import {
  ContractStatus,
  type CursorMeta,
  type EarningsLedgerEntry,
  type EarningsLedgerQuery,
  ErrorCode,
  type PayoutListQuery,
  type PayoutSlipView,
  type PayoutTransactionView,
} from "@aurevia/shared";
import { HttpStatus, Injectable } from "@nestjs/common";
import { AppException } from "../../common/exceptions/app.exception";
import { ownedWhere } from "../../common/utils/ownership";
import { Paginated, paginateCursor, toPrismaCursor } from "../../common/utils/pagination";
import { PrismaService } from "../../infra/prisma/prisma.service";
import { CreatorsService } from "../creators/creators.service";

/** A contract is "earnings" once work has been delivered — before that there is nothing to
 *  show on the ledger (it is an open contract, visible instead on the Jobs/Work pages). */
const LEDGER_STATUSES: ContractStatus[] = [
  ContractStatus.DELIVERED,
  ContractStatus.REVISION_REQUESTED,
  ContractStatus.APPROVED,
  ContractStatus.PAYOUT_PENDING,
  ContractStatus.PAID_OUT,
];

@Injectable()
export class EarningsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly creators: CreatorsService,
  ) {}

  async summary(
    userId: string,
  ): Promise<{ lifetimeNetPaise: number; pendingPaise: number; paidThisMonthPaise: number }> {
    const creator = await this.creators.findProfile(userId);
    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    startOfMonth.setHours(0, 0, 0, 0);

    const [lifetime, pending, paidThisMonth] = await Promise.all([
      this.prisma.payout.aggregate({
        where: { creatorId: creator.id, status: "PAID" },
        _sum: { netPaise: true },
      }),
      this.prisma.contract.findMany({
        where: {
          creatorId: creator.id,
          status: { in: [ContractStatus.APPROVED, ContractStatus.PAYOUT_PENDING] },
        },
        select: { agreedPaise: true },
      }),
      this.prisma.payout.aggregate({
        where: { creatorId: creator.id, status: "PAID", paidAt: { gte: startOfMonth } },
        _sum: { netPaise: true },
      }),
    ]);

    return {
      lifetimeNetPaise: lifetime._sum.netPaise ?? 0,
      // Pending shows the gross agreed amount — the exact net depends on rates at payout time,
      // which have not been locked in yet for a contract that has not been paid out.
      pendingPaise: pending.reduce((sum, c) => sum + c.agreedPaise, 0),
      paidThisMonthPaise: paidThisMonth._sum.netPaise ?? 0,
    };
  }

  async ledger(
    userId: string,
    query: EarningsLedgerQuery,
  ): Promise<Paginated<EarningsLedgerEntry, CursorMeta>> {
    const creator = await this.creators.findProfile(userId);
    const rows = await this.prisma.contract.findMany({
      where: { creatorId: creator.id, status: { in: LEDGER_STATUSES } },
      include: {
        job: { select: { title: true } },
        payouts: { orderBy: { createdAt: "desc" }, take: 1 },
      },
      orderBy: { updatedAt: "desc" },
      ...toPrismaCursor(query),
    });
    // paginateCursor needs `.id` on each row to compute nextCursor, so it runs on the raw
    // Contract rows first and the view mapping happens after, reusing the same cursor meta.
    const page = paginateCursor(rows, query);
    const items: EarningsLedgerEntry[] = page.items.map((c) => {
      const payout = c.payouts[0];
      return {
        contractId: c.id,
        jobTitle: c.job?.title ?? "Direct offer",
        grossPaise: payout?.grossPaise ?? c.agreedPaise,
        commissionPaise: payout?.commissionPaise ?? 0,
        tdsPaise: payout?.tdsPaise ?? 0,
        netPaise: payout?.netPaise ?? c.agreedPaise,
        contractStatus: c.status,
        payoutStatus: payout?.status ?? null,
        createdAt: c.createdAt.toISOString(),
      };
    });
    return new Paginated(items, page.meta);
  }

  async payouts(
    userId: string,
    query: PayoutListQuery,
  ): Promise<Paginated<PayoutTransactionView, CursorMeta>> {
    const creator = await this.creators.findProfile(userId);
    const rows = await this.prisma.payout.findMany({
      where: { creatorId: creator.id, ...(query.status ? { status: query.status } : {}) },
      include: { contract: { include: { job: { select: { title: true } } } } },
      orderBy: { createdAt: "desc" },
      ...toPrismaCursor(query),
    });
    return paginateCursor(
      rows.map((p) => ({
        id: p.id,
        contractId: p.contractId,
        jobTitle: p.contract.job?.title ?? "Direct offer",
        grossPaise: p.grossPaise,
        commissionPaise: p.commissionPaise,
        tdsPaise: p.tdsPaise,
        netPaise: p.netPaise,
        utr: p.utr,
        status: p.status,
        paidAt: p.paidAt?.toISOString() ?? null,
        createdAt: p.createdAt.toISOString(),
      })),
      query,
    );
  }

  async slip(userId: string, payoutId: string): Promise<PayoutSlipView> {
    const creator = await this.creators.findProfile(userId);
    const payout = await this.prisma.payout.findFirst({
      where: ownedWhere(payoutId, { ownerField: "creatorId", ownerId: creator.id }),
      include: {
        contract: {
          include: {
            job: { select: { title: true } },
            business: { select: { businessName: true } },
          },
        },
      },
    });
    if (!payout) {
      throw new AppException(HttpStatus.NOT_FOUND, ErrorCode.PROFILE_NOT_FOUND, "Payout not found");
    }
    return {
      payoutId: payout.id,
      jobTitle: payout.contract.job?.title ?? "Direct offer",
      businessName: payout.contract.business.businessName,
      grossPaise: payout.grossPaise,
      commissionPaise: payout.commissionPaise,
      tdsPaise: payout.tdsPaise,
      netPaise: payout.netPaise,
      utr: payout.utr,
      paidAt: payout.paidAt?.toISOString() ?? null,
      createdAt: payout.createdAt.toISOString(),
    };
  }
}
