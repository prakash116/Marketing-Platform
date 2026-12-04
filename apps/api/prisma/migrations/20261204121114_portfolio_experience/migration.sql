-- CreateEnum
CREATE TYPE "experience_type" AS ENUM ('BRAND_COLLAB', 'AGENCY', 'FREELANCE', 'FULL_TIME', 'EVENT');

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "media_purpose" ADD VALUE 'LOGO';
ALTER TYPE "media_purpose" ADD VALUE 'CERTIFICATE';

-- CreateTable
CREATE TABLE "creator_experiences" (
    "id" TEXT NOT NULL,
    "creator_id" TEXT NOT NULL,
    "title" VARCHAR(80) NOT NULL,
    "organisation" VARCHAR(80) NOT NULL,
    "type" "experience_type" NOT NULL,
    "start_date" DATE NOT NULL,
    "end_date" DATE,
    "is_current" BOOLEAN NOT NULL DEFAULT false,
    "location" VARCHAR(80),
    "description" VARCHAR(500),
    "logo_media_id" TEXT,
    "order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "creator_experiences_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "creator_experiences_creator_id_order_idx" ON "creator_experiences"("creator_id", "order");

-- CreateIndex
CREATE INDEX "creator_experiences_logo_media_id_idx" ON "creator_experiences"("logo_media_id");

-- AddForeignKey
ALTER TABLE "creator_experiences" ADD CONSTRAINT "creator_experiences_creator_id_fkey" FOREIGN KEY ("creator_id") REFERENCES "creator_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "creator_experiences" ADD CONSTRAINT "creator_experiences_logo_media_id_fkey" FOREIGN KEY ("logo_media_id") REFERENCES "media_files"("id") ON DELETE SET NULL ON UPDATE CASCADE;
