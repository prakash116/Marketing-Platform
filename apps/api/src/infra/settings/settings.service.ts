import {
  DEFAULT_PAYMENT_RATES,
  INVOICE_PREFIX_SETTING_KEY,
  type PaymentRates,
  PAYMENT_RATE_SETTING_KEYS,
} from "@aurevia/shared";
import { Injectable, Logger } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";

/**
 * Runtime-tunable business settings, read from the `Setting` table. `prisma/seed.ts` creates
 * every key this reads; the fallback to `DEFAULT_PAYMENT_RATES` only matters if a row was
 * deleted by hand, and logs a warning when it is used so that is never silent.
 */
@Injectable()
export class SettingsService {
  private readonly logger = new Logger(SettingsService.name);

  constructor(private readonly prisma: PrismaService) {}

  async paymentRates(): Promise<PaymentRates> {
    const keys = Object.values(PAYMENT_RATE_SETTING_KEYS);
    const rows = await this.prisma.setting.findMany({ where: { key: { in: keys } } });
    const byKey = new Map(rows.map((r) => [r.key, r.value]));

    const rates = {} as PaymentRates;
    for (const [field, key] of Object.entries(PAYMENT_RATE_SETTING_KEYS) as [
      keyof PaymentRates,
      string,
    ][]) {
      const value = byKey.get(key);
      if (typeof value === "number") {
        rates[field] = value;
      } else {
        this.logger.warn(`Setting "${key}" missing or not a number; using the default rate`);
        rates[field] = DEFAULT_PAYMENT_RATES[field];
      }
    }
    return rates;
  }

  async invoicePrefix(): Promise<string> {
    const row = await this.prisma.setting.findUnique({
      where: { key: INVOICE_PREFIX_SETTING_KEY },
    });
    return typeof row?.value === "string" ? row.value : "AUR";
  }
}
