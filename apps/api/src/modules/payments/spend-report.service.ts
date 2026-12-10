import {
  formatINR,
  type SpendReport,
  type SpendReportQuery,
  type SpendReportRow,
} from "@aurevia/shared";
import { Injectable } from "@nestjs/common";
import { PrismaService } from "../../infra/prisma/prisma.service";
import { BusinessService } from "../business/business.service";

const IST_OFFSET_MS = 330 * 60 * 1000;

/** `YYYY-MM` of a date in Asia/Kolkata. */
function istMonth(date: Date): string {
  return new Date(date.getTime() + IST_OFFSET_MS).toISOString().slice(0, 7);
}

function csvEscape(value: string): string {
  return /[",\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
}

@Injectable()
export class SpendReportService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly business: BusinessService,
  ) {}

  async report(userId: string, query: SpendReportQuery): Promise<SpendReport> {
    const business = await this.business.findProfile(userId);
    const payments = await this.prisma.payment.findMany({
      where: {
        payerBusinessId: business.id,
        status: "VERIFIED",
        ...(query.from || query.to
          ? {
              updatedAt: {
                ...(query.from ? { gte: query.from } : {}),
                ...(query.to ? { lte: query.to } : {}),
              },
            }
          : {}),
      },
      include: {
        contract: {
          select: {
            jobId: true,
            offerId: true,
            job: { select: { title: true } },
            offer: { select: { title: true } },
            creator: { select: { id: true, displayName: true, username: true } },
          },
        },
      },
      orderBy: { updatedAt: "asc" },
    });

    const rows = new Map<string, SpendReportRow>();
    let totalPaise = 0;
    for (const p of payments) {
      totalPaise += p.totalPaise;
      let key: string;
      let label: string;
      if (query.groupBy === "creator") {
        key = p.contract.creator.id;
        label = p.contract.creator.displayName ?? p.contract.creator.username ?? "Creator";
      } else if (query.groupBy === "job") {
        key = p.contract.jobId ?? p.contract.offerId ?? "direct";
        label = p.contract.job?.title ?? p.contract.offer?.title ?? "Direct offer";
      } else {
        key = istMonth(p.updatedAt);
        label = key;
      }
      const row = rows.get(key) ?? { key, label, payments: 0, spendPaise: 0 };
      row.payments += 1;
      row.spendPaise += p.totalPaise;
      rows.set(key, row);
    }

    return {
      groupBy: query.groupBy,
      from: query.from?.toISOString() ?? null,
      to: query.to?.toISOString() ?? null,
      rows: [...rows.values()],
      totalPaise,
    };
  }

  async csv(userId: string, query: SpendReportQuery): Promise<string> {
    const report = await this.report(userId, query);
    const header =
      query.groupBy === "month" ? "Month" : query.groupBy === "creator" ? "Creator" : "Job";
    const lines = [
      `${header},Payments,Spend (INR)`,
      ...report.rows.map(
        (r) => `${csvEscape(r.label)},${r.payments},${csvEscape(formatINR(r.spendPaise))}`,
      ),
      `Total,${report.rows.reduce((n, r) => n + r.payments, 0)},${csvEscape(formatINR(report.totalPaise))}`,
    ];
    return lines.join("\n");
  }
}
