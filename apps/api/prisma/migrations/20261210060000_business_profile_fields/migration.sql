-- CreateEnum
CREATE TYPE "business_account_type" AS ENUM ('BUSINESS', 'AGENCY');

-- CreateEnum
CREATE TYPE "business_status" AS ENUM ('DRAFT', 'ACTIVE', 'SUSPENDED');

-- CreateEnum
CREATE TYPE "team_size" AS ENUM ('SOLO', 'T2_10', 'T11_50', 'T51_200', 'T200_PLUS');

-- AlterTable
ALTER TABLE "business_profiles" ADD COLUMN     "about" VARCHAR(1000),
ADD COLUMN     "account_type" "business_account_type" NOT NULL DEFAULT 'BUSINESS',
ADD COLUMN     "address_line" VARCHAR(200),
ADD COLUMN     "anonymized_at" TIMESTAMPTZ(3),
ADD COLUMN     "billing_address_json" JSONB,
ADD COLUMN     "category_id" TEXT,
ADD COLUMN     "completion_percent" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "cover_media_id" TEXT,
ADD COLUMN     "delete_reason" TEXT,
ADD COLUMN     "deleted_at" TIMESTAMPTZ(3),
ADD COLUMN     "founded_year" INTEGER,
ADD COLUMN     "invoice_email" TEXT,
ADD COLUMN     "languages" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "legal_name" TEXT,
ADD COLUMN     "onboarding_completed_at" TIMESTAMPTZ(3),
ADD COLUMN     "onboarding_step" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "slug" TEXT,
ADD COLUMN     "slug_changed_at" TIMESTAMPTZ(3),
ADD COLUMN     "socials" JSONB,
ADD COLUMN     "state" TEXT,
ADD COLUMN     "status" "business_status" NOT NULL DEFAULT 'DRAFT',
ADD COLUMN     "status_reason" TEXT,
ADD COLUMN     "tagline" VARCHAR(80),
ADD COLUMN     "team_size" "team_size",
ADD COLUMN     "verification_status" "verification_status" NOT NULL DEFAULT 'NONE',
ADD COLUMN     "website" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "business_profiles_slug_key" ON "business_profiles"("slug");

-- CreateIndex
CREATE INDEX "business_profiles_category_id_idx" ON "business_profiles"("category_id");

-- CreateIndex
CREATE INDEX "business_profiles_cover_media_id_idx" ON "business_profiles"("cover_media_id");

-- CreateIndex
CREATE INDEX "business_profiles_status_deleted_at_idx" ON "business_profiles"("status", "deleted_at");

-- AddForeignKey
ALTER TABLE "business_profiles" ADD CONSTRAINT "business_profiles_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "categories"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "business_profiles" ADD CONSTRAINT "business_profiles_cover_media_id_fkey" FOREIGN KEY ("cover_media_id") REFERENCES "media_files"("id") ON DELETE SET NULL ON UPDATE CASCADE;


-- Data-safe conversion: keep old free-text billing addresses as { line1 }.
UPDATE "business_profiles"
SET "billing_address_json" = jsonb_build_object('line1', "billing_address")
WHERE "billing_address" IS NOT NULL;

ALTER TABLE "business_profiles" DROP COLUMN "billing_address";

-- Existing businesses predate the wizard: mark them active and fully onboarded.
UPDATE "business_profiles"
SET "status" = 'ACTIVE', "onboarding_step" = 5, "onboarding_completed_at" = now()
WHERE "business_name" IS NOT NULL;
