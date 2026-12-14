-- CreateEnum
CREATE TYPE "offer_status" AS ENUM ('PENDING', 'ACCEPTED', 'DECLINED', 'WITHDRAWN', 'EXPIRED');

-- AlterTable
ALTER TABLE "contracts" ADD COLUMN     "offer_id" TEXT,
ALTER COLUMN "job_id" DROP NOT NULL;

-- CreateTable
CREATE TABLE "offers" (
    "id" TEXT NOT NULL,
    "business_id" TEXT NOT NULL,
    "creator_id" TEXT NOT NULL,
    "title" VARCHAR(120) NOT NULL,
    "brief" VARCHAR(2000) NOT NULL,
    "deliverables" "deliverable"[],
    "amount_paise" INTEGER NOT NULL,
    "deliver_by" TIMESTAMPTZ(3) NOT NULL,
    "message" VARCHAR(1000),
    "status" "offer_status" NOT NULL DEFAULT 'PENDING',
    "expires_at" TIMESTAMPTZ(3) NOT NULL,
    "responded_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "offers_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "offers_business_id_status_idx" ON "offers"("business_id", "status");

-- CreateIndex
CREATE INDEX "offers_creator_id_status_idx" ON "offers"("creator_id", "status");

-- CreateIndex
CREATE INDEX "offers_status_expires_at_idx" ON "offers"("status", "expires_at");

-- CreateIndex
CREATE UNIQUE INDEX "contracts_offer_id_key" ON "contracts"("offer_id");

-- AddForeignKey
ALTER TABLE "contracts" ADD CONSTRAINT "contracts_offer_id_fkey" FOREIGN KEY ("offer_id") REFERENCES "offers"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "offers" ADD CONSTRAINT "offers_business_id_fkey" FOREIGN KEY ("business_id") REFERENCES "business_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "offers" ADD CONSTRAINT "offers_creator_id_fkey" FOREIGN KEY ("creator_id") REFERENCES "creator_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

