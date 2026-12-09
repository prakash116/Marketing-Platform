-- CreateEnum
CREATE TYPE "dispute_status" AS ENUM ('OPEN', 'RESOLVED');

-- CreateTable
CREATE TABLE "contract_disputes" (
    "id" TEXT NOT NULL,
    "contract_id" TEXT NOT NULL,
    "raised_by_id" TEXT NOT NULL,
    "reason" VARCHAR(1000) NOT NULL,
    "media_ids" TEXT[],
    "status" "dispute_status" NOT NULL DEFAULT 'OPEN',
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "contract_disputes_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "contract_disputes_contract_id_idx" ON "contract_disputes"("contract_id");

-- CreateIndex
CREATE INDEX "contract_disputes_status_idx" ON "contract_disputes"("status");

-- AddForeignKey
ALTER TABLE "contract_disputes" ADD CONSTRAINT "contract_disputes_contract_id_fkey" FOREIGN KEY ("contract_id") REFERENCES "contracts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

