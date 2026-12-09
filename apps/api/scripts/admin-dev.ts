/**
 * Dev-only stand-in for the super-admin screens, which are out of scope for the business-side
 * PR. Runs the real admin services, so side effects (invoice creation, notifications, cache
 * busting) match what the future admin UI will do.
 *
 *   pnpm --filter @aurevia/api admin:dev verify-payment <utr-or-id>
 *   pnpm --filter @aurevia/api admin:dev reject-payment <utr-or-id> [reason]
 *   pnpm --filter @aurevia/api admin:dev verify-business <slug-or-phone> approve|reject [reason]
 *
 * TODO(admin): delete this script when the admin screens land.
 */
/* eslint-disable no-console -- CLI output is the point of this dev script */
import { NestFactory } from "@nestjs/core";
import { AppModule } from "../src/app.module";
import { PrismaService } from "../src/infra/prisma/prisma.service";
import { BusinessVerificationService } from "../src/modules/business/business-verification.service";
import { AdminPaymentsService } from "../src/modules/payments/admin-payments.service";

async function main(): Promise<void> {
  if (process.env.NODE_ENV === "production") {
    throw new Error("admin:dev is refused in production");
  }
  const [action, target, ...rest] = process.argv.slice(2);
  if (!action || !target) {
    throw new Error("usage: admin:dev <verify-payment|reject-payment|verify-business> <target> …");
  }

  const app = await NestFactory.createApplicationContext(AppModule, { logger: ["error"] });
  try {
    const prisma = app.get(PrismaService);
    const admin = await prisma.user.findFirst({ where: { roles: { has: "ADMIN" } } });
    if (!admin) throw new Error("No ADMIN user; run pnpm db:seed:dev first");

    if (action === "verify-payment" || action === "reject-payment") {
      const payment = await prisma.payment.findFirst({
        where: { OR: [{ id: target }, { utr: target }] },
      });
      if (!payment) throw new Error(`No payment with id or UTR ${target}`);
      const payments = app.get(AdminPaymentsService);
      if (action === "verify-payment") {
        await payments.verifyPayment(admin.id, payment.id);
        console.log(`Payment ${payment.id} (UTR ${payment.utr}) verified`);
      } else {
        await payments.rejectPayment(admin.id, payment.id, {
          reason: rest.join(" ") || "Rejected via admin:dev",
        });
        console.log(`Payment ${payment.id} (UTR ${payment.utr}) rejected`);
      }
      return;
    }

    if (action === "verify-business") {
      const [decision, ...reasonParts] = rest;
      if (decision !== "approve" && decision !== "reject") {
        throw new Error("usage: admin:dev verify-business <slug-or-phone> approve|reject [reason]");
      }
      const profile = await prisma.businessProfile.findFirst({
        where: { OR: [{ slug: target }, { user: { phone: target } }] },
      });
      if (!profile) throw new Error(`No business with slug or phone ${target}`);
      const verification = app.get(BusinessVerificationService);
      await verification.review(
        profile.id,
        decision === "approve" ? "APPROVE" : "REJECT",
        admin.id,
        reasonParts.join(" ") || undefined,
      );
      console.log(`Business ${profile.businessName ?? profile.id} verification: ${decision}`);
      return;
    }

    throw new Error(`Unknown action ${action}`);
  } finally {
    await app.close();
  }
}

main().catch((err: unknown) => {
  console.error(err instanceof Error ? err.message : err);
  process.exitCode = 1;
});
