-- AlterTable
ALTER TABLE "contract_reviews" ADD COLUMN     "featured_consent" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "testimonials" (
    "id" TEXT NOT NULL,
    "name" VARCHAR(80) NOT NULL,
    "role" VARCHAR(80) NOT NULL,
    "business" VARCHAR(120) NOT NULL,
    "city" VARCHAR(80) NOT NULL,
    "quote" VARCHAR(400) NOT NULL,
    "rating" INTEGER NOT NULL DEFAULT 5,
    "avatar_media_id" TEXT,
    "order" INTEGER NOT NULL DEFAULT 0,
    "is_published" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "testimonials_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "contract_reviews_featured_consent_rating_idx" ON "contract_reviews"("featured_consent", "rating");

-- CreateIndex
CREATE INDEX "testimonials_is_published_order_idx" ON "testimonials"("is_published", "order");

-- AddForeignKey
ALTER TABLE "testimonials" ADD CONSTRAINT "testimonials_avatar_media_id_fkey" FOREIGN KEY ("avatar_media_id") REFERENCES "media_files"("id") ON DELETE SET NULL ON UPDATE CASCADE;
