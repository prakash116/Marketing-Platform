-- T24: creator progress updates on a contract.
CREATE TABLE "contract_updates" (
    "id" TEXT NOT NULL,
    "contract_id" TEXT NOT NULL,
    "note" VARCHAR(1000) NOT NULL,
    "media_ids" TEXT[],
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "contract_updates_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "contract_updates_contract_id_created_at_idx" ON "contract_updates"("contract_id", "created_at");

ALTER TABLE "contract_updates" ADD CONSTRAINT "contract_updates_contract_id_fkey" FOREIGN KEY ("contract_id") REFERENCES "contracts"("id") ON DELETE CASCADE ON UPDATE CASCADE;
