import { type DemoRequestInput, type DemoRequestReceipt } from "@aurevia/shared";
import { Injectable, Logger } from "@nestjs/common";
import { ConfigService } from "../../config/config.service";
import { MailService } from "../../infra/mail/mail.service";
import { PrismaService } from "../../infra/prisma/prisma.service";

/** Escape the four characters that matter inside an HTML text node or attribute. */
function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

/**
 * "Book a demo" requests from the public site. The row is the record; the email is the
 * alert. A mail failure is logged, never surfaced: the visitor has done their part.
 */
@Injectable()
export class LeadsService {
  private readonly logger = new Logger(LeadsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly mail: MailService,
    private readonly config: ConfigService,
  ) {}

  async createDemoRequest(input: DemoRequestInput): Promise<DemoRequestReceipt> {
    const row = await this.prisma.demoRequest.create({
      data: {
        name: input.name,
        phone: input.phone,
        businessName: input.businessName,
        industry: input.industry,
        city: input.city || null,
        slot: input.slot,
        note: input.note || null,
        source: input.source || null,
      },
      select: { id: true, createdAt: true },
    });

    try {
      await this.mail.send({
        to: this.inbox(),
        subject: `Demo request: ${input.businessName} (${input.industry})`,
        text: this.plainText(input, row.id),
        html: this.html(input, row.id),
      });
    } catch (error) {
      this.logger.warn({ err: error, id: row.id }, "Demo request saved but the alert mail failed");
    }

    return { id: row.id, createdAt: row.createdAt.toISOString() };
  }

  /** `LEADS_INBOX`, else the bare address inside `MAIL_FROM` ("Name <addr>" or "addr"). */
  inbox(): string {
    const configured = this.config.get("LEADS_INBOX");
    if (configured) return configured;
    const from = this.config.get("MAIL_FROM");
    const match = /<([^>]+)>/.exec(from);
    return match?.[1] ?? from;
  }

  private rows(input: DemoRequestInput): Array<[string, string]> {
    return [
      ["Name", input.name],
      ["Phone", input.phone],
      ["Business", input.businessName],
      ["Industry", input.industry],
      ["City", input.city ?? "—"],
      ["Call them", input.slot],
      ["Note", input.note ?? "—"],
      ["Came from", input.source ?? "—"],
    ];
  }

  private plainText(input: DemoRequestInput, id: string): string {
    return [
      ...this.rows(input).map(([label, value]) => `${label}: ${value}`),
      "",
      `Request id: ${id}`,
    ].join("\n");
  }

  private html(input: DemoRequestInput, id: string): string {
    const cells = this.rows(input)
      .map(
        ([label, value]) =>
          `<tr><td style="padding:6px 12px 6px 0;color:#64748b;font-size:13px;vertical-align:top;">${escapeHtml(label)}</td>` +
          `<td style="padding:6px 0;font-size:14px;color:#0f172a;white-space:pre-wrap;">${escapeHtml(value)}</td></tr>`,
      )
      .join("");
    return (
      `<div style="font-family:ui-sans-serif,system-ui,sans-serif;max-width:560px;">` +
      `<h2 style="margin:0 0 12px;font-size:18px;color:#0f172a;">New demo request</h2>` +
      `<table style="border-collapse:collapse;">${cells}</table>` +
      `<p style="margin:16px 0 0;font-size:12px;color:#94a3b8;">Request id ${escapeHtml(id)}</p></div>`
    );
  }
}
