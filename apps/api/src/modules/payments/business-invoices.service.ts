import {
  type BusinessInvoiceView,
  type CursorMeta,
  ErrorCode,
  formatINR,
  type InvoiceListQuery,
} from "@aurevia/shared";
import { HttpStatus, Injectable } from "@nestjs/common";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { AppException } from "../../common/exceptions/app.exception";
import { Paginated, paginateCursor, toPrismaCursor } from "../../common/utils/pagination";
import { ConfigService } from "../../config/config.service";
import { PrismaService } from "../../infra/prisma/prisma.service";
import { StorageService } from "../../infra/storage/storage.service";
import { BusinessService } from "../business/business.service";

interface InvoiceLine {
  label: string;
  amountPaise: number;
}

const invoiceNotFound = () =>
  new AppException(HttpStatus.NOT_FOUND, ErrorCode.PROFILE_NOT_FOUND, "Invoice not found");

@Injectable()
export class BusinessInvoicesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly business: BusinessService,
    private readonly storage: StorageService,
    private readonly config: ConfigService,
  ) {}

  async list(
    userId: string,
    query: InvoiceListQuery,
  ): Promise<Paginated<BusinessInvoiceView, CursorMeta>> {
    const business = await this.business.findProfile(userId);
    const rows = await this.prisma.invoice.findMany({
      where: { businessId: business.id },
      include: {
        contract: {
          select: {
            job: { select: { title: true } },
            offer: { select: { title: true } },
            creator: { select: { displayName: true, username: true } },
          },
        },
      },
      orderBy: { createdAt: "desc" },
      ...toPrismaCursor(query),
    });
    const items: BusinessInvoiceView[] = rows.map((inv) => ({
      id: inv.id,
      number: inv.number,
      contractId: inv.contractId,
      title: inv.contract.job?.title ?? inv.contract.offer?.title ?? "Direct offer",
      creatorName: inv.contract.creator.displayName ?? inv.contract.creator.username ?? "Creator",
      totalPaise: (inv.totals as { totalPaise: number }).totalPaise,
      createdAt: inv.createdAt.toISOString(),
    }));
    return paginateCursor(items, query);
  }

  /** Returns a short-lived signed URL for the invoice PDF, rendering it on first request. */
  async pdfUrl(userId: string, invoiceId: string): Promise<{ url: string }> {
    const business = await this.business.findProfile(userId);
    const invoice = await this.prisma.invoice.findFirst({
      where: { id: invoiceId, businessId: business.id },
      include: {
        business: {
          select: {
            businessName: true,
            legalName: true,
            gstin: true,
            billingAddress: true,
            addressLine: true,
            state: true,
          },
        },
      },
    });
    if (!invoice) throw invoiceNotFound();

    let key = invoice.pdfKey;
    if (!key) {
      const pdf = await this.render(invoice);
      key = `invoices/${invoice.businessId}/${invoice.number.replace(/\//g, "-")}.pdf`;
      await this.storage.put(key, pdf, "application/pdf", "private, max-age=0");
      await this.prisma.invoice.update({ where: { id: invoiceId }, data: { pdfKey: key } });
    }
    const url = await this.storage.createPresignedDownload(key, 300);
    return { url };
  }

  private async render(invoice: {
    number: string;
    createdAt: Date;
    lines: unknown;
    totals: unknown;
    business: {
      businessName: string | null;
      legalName: string | null;
      gstin: string | null;
      billingAddress: unknown;
      addressLine: string | null;
    };
  }): Promise<Buffer> {
    const lines = invoice.lines as InvoiceLine[];
    const totals = invoice.totals as { totalPaise: number; gstPaise?: number };
    const billing = (invoice.business.billingAddress ?? {}) as Partial<
      Record<"line1" | "line2" | "city" | "state" | "pincode", string>
    >;
    const buyerName = invoice.business.legalName ?? invoice.business.businessName ?? "Customer";
    const buyerAddress = [
      billing.line1 ?? invoice.business.addressLine,
      billing.line2,
      [billing.city, billing.state, billing.pincode].filter(Boolean).join(", "),
    ]
      .filter(Boolean)
      .join("\n");

    const companyName = this.config.get("COMPANY_LEGAL_NAME");
    const companyGstin = this.config.get("COMPANY_GSTIN");
    const companyAddress = this.config.get("COMPANY_ADDRESS");
    // The PDF standard fonts are WinAnsi-encoded and cannot draw the rupee sign.
    const inr = (paise: number) => `Rs ${formatINR(paise).replace("₹", "")}`;

    const doc = await PDFDocument.create();
    const page = doc.addPage([595, 842]); // A4 in points
    const font = await doc.embedFont(StandardFonts.Helvetica);
    const bold = await doc.embedFont(StandardFonts.HelveticaBold);
    let y = 792;
    const write = (text: string, size = 10, useBold = false, gray = false) => {
      page.drawText(text, {
        x: 50,
        y,
        size,
        font: useBold ? bold : font,
        color: gray ? rgb(0.35, 0.35, 0.35) : rgb(0, 0, 0),
      });
      y -= size + 6;
    };

    write(companyName, 18, true);
    if (companyAddress) write(companyAddress, 10, false, true);
    if (companyGstin) write(`GSTIN: ${companyGstin}`, 10, false, true);
    y -= 10;

    write("TAX INVOICE", 14, true);
    write(`Invoice no: ${invoice.number}`);
    write(`Date: ${invoice.createdAt.toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata" })}`);
    y -= 10;

    write("Billed to:", 11, true);
    write(buyerName);
    for (const addressLine of buyerAddress.split("\n")) write(addressLine);
    if (invoice.business.gstin) write(`GSTIN: ${invoice.business.gstin}`);
    y -= 10;

    for (const line of lines) write(`${line.label}  -  ${inr(line.amountPaise)}`);
    y -= 6;
    write(`Total: ${inr(totals.totalPaise)}`, 12, true);

    return Buffer.from(await doc.save());
  }
}
