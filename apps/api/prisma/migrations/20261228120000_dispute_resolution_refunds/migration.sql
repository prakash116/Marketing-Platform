-- Dispute resolution + refunds (closes the two TODO(admin) gaps from the launch audit).

-- AlterEnum: a contract whose payment was returned to the business after a dispute.
ALTER TYPE "contract_status" ADD VALUE 'REFUNDED';

-- AlterEnum: a verified payment that was returned.
ALTER TYPE "payment_status" ADD VALUE 'REFUNDED';

-- CreateEnum
CREATE TYPE "dispute_resolution" AS ENUM ('RESUME', 'RELEASE', 'REFUND');

-- AlterTable: who refunded which payment, with the UTR of the transfer back.
ALTER TABLE "payments" ADD COLUMN     "refund_utr" TEXT,
ADD COLUMN     "refunded_by_id" TEXT,
ADD COLUMN     "refunded_at" TIMESTAMPTZ(3);

-- AlterTable: how, by whom and when a dispute was decided.
ALTER TABLE "contract_disputes" ADD COLUMN     "resolution" "dispute_resolution",
ADD COLUMN     "resolution_note" VARCHAR(1000),
ADD COLUMN     "resolved_by_id" TEXT,
ADD COLUMN     "resolved_at" TIMESTAMPTZ(3);

-- AlterTable: landing testimonials written by us as illustrations are labelled as such.
-- Every row that exists today came from seed-dev, so they are all samples.
ALTER TABLE "testimonials" ADD COLUMN     "is_sample" BOOLEAN NOT NULL DEFAULT false;
UPDATE "testimonials" SET "is_sample" = true;

-- AddForeignKey
ALTER TABLE "payments" ADD CONSTRAINT "payments_refunded_by_id_fkey" FOREIGN KEY ("refunded_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "contract_disputes" ADD CONSTRAINT "contract_disputes_resolved_by_id_fkey" FOREIGN KEY ("resolved_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
