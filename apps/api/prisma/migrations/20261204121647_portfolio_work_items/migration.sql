-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "sample_kind" ADD VALUE 'VIDEO_LINK';
ALTER TYPE "sample_kind" ADD VALUE 'REEL_LINK';
ALTER TYPE "sample_kind" ADD VALUE 'CAMPAIGN';

-- AlterTable
ALTER TABLE "creator_samples" ADD COLUMN     "brand_name" VARCHAR(80),
ADD COLUMN     "category" VARCHAR(40),
ADD COLUMN     "contract_id" TEXT,
ADD COLUMN     "is_featured" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "metrics" JSONB,
ADD COLUMN     "published_at" DATE,
ADD COLUMN     "thumbnail_media_id" TEXT;

-- CreateIndex
CREATE INDEX "creator_samples_thumbnail_media_id_idx" ON "creator_samples"("thumbnail_media_id");

-- CreateIndex
CREATE INDEX "creator_samples_contract_id_idx" ON "creator_samples"("contract_id");

-- CreateIndex
CREATE INDEX "creator_samples_creator_id_is_featured_idx" ON "creator_samples"("creator_id", "is_featured");

-- AddForeignKey
ALTER TABLE "creator_samples" ADD CONSTRAINT "creator_samples_thumbnail_media_id_fkey" FOREIGN KEY ("thumbnail_media_id") REFERENCES "media_files"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "creator_samples" ADD CONSTRAINT "creator_samples_contract_id_fkey" FOREIGN KEY ("contract_id") REFERENCES "contracts"("id") ON DELETE SET NULL ON UPDATE CASCADE;
