-- AlterTable
ALTER TABLE "payments" ADD COLUMN     "rejection_reason" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "payments_utr_key" ON "payments"("utr");

