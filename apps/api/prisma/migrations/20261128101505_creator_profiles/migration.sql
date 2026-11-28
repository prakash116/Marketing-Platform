-- CreateEnum
CREATE TYPE "creator_status" AS ENUM ('DRAFT', 'ACTIVE', 'SUSPENDED');

-- CreateEnum
CREATE TYPE "verification_status" AS ENUM ('PENDING', 'NONE', 'VERIFIED', 'REJECTED');

-- CreateEnum
CREATE TYPE "verification_request_status" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

-- CreateEnum
CREATE TYPE "gender" AS ENUM ('MALE', 'FEMALE', 'NON_BINARY', 'PREFER_NOT_TO_SAY');

-- CreateEnum
CREATE TYPE "platform" AS ENUM ('INSTAGRAM', 'YOUTUBE', 'FACEBOOK', 'MOJ', 'JOSH', 'LINKEDIN', 'X', 'SNAPCHAT', 'OTHER');

-- CreateEnum
CREATE TYPE "deliverable" AS ENUM ('INSTA_REEL', 'INSTA_STORY', 'INSTA_POST', 'YT_VIDEO', 'YT_SHORT', 'STORE_VISIT', 'EVENT_APPEARANCE', 'UGC_VIDEO', 'CUSTOM');

-- CreateEnum
CREATE TYPE "sample_kind" AS ENUM ('IMAGE', 'LINK');

-- CreateTable
CREATE TABLE "business_profiles" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "business_name" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "business_profiles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "creator_profiles" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "username" TEXT,
    "display_name" TEXT,
    "bio" VARCHAR(500),
    "avatar_media_id" TEXT,
    "cover_media_id" TEXT,
    "city_id" TEXT,
    "languages" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "gender" "gender",
    "date_of_birth" DATE,
    "status" "creator_status" NOT NULL DEFAULT 'DRAFT',
    "onboarding_step" INTEGER NOT NULL DEFAULT 0,
    "onboarding_completed_at" TIMESTAMPTZ(3),
    "username_changed_at" TIMESTAMPTZ(3),
    "verification_status" "verification_status" NOT NULL DEFAULT 'NONE',
    "completion_percent" INTEGER NOT NULL DEFAULT 0,
    "total_followers" INTEGER NOT NULL DEFAULT 0,
    "status_reason" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "creator_profiles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "creator_platforms" (
    "id" TEXT NOT NULL,
    "creator_id" TEXT NOT NULL,
    "platform" "platform" NOT NULL,
    "handle" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "followers" INTEGER NOT NULL,
    "avg_views" INTEGER,
    "is_primary" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "creator_platforms_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "creator_profile_types" (
    "creator_id" TEXT NOT NULL,
    "creator_type_id" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "creator_profile_types_pkey" PRIMARY KEY ("creator_id","creator_type_id")
);

-- CreateTable
CREATE TABLE "creator_profile_categories" (
    "creator_id" TEXT NOT NULL,
    "category_id" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "creator_profile_categories_pkey" PRIMARY KEY ("creator_id","category_id")
);

-- CreateTable
CREATE TABLE "creator_rates" (
    "id" TEXT NOT NULL,
    "creator_id" TEXT NOT NULL,
    "deliverable" "deliverable" NOT NULL,
    "custom_label" TEXT,
    "price_paise" INTEGER NOT NULL,
    "note" TEXT,
    "order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "creator_rates_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "creator_samples" (
    "id" TEXT NOT NULL,
    "creator_id" TEXT NOT NULL,
    "kind" "sample_kind" NOT NULL,
    "media_id" TEXT,
    "url" TEXT,
    "title" TEXT,
    "platform" "platform",
    "order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "creator_samples_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "creator_payout_details" (
    "id" TEXT NOT NULL,
    "creator_id" TEXT NOT NULL,
    "upi_id" TEXT NOT NULL,
    "pan_encrypted" TEXT NOT NULL,
    "pan_last4" TEXT NOT NULL,
    "gstin" TEXT,
    "legal_name" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "creator_payout_details_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "verification_requests" (
    "id" TEXT NOT NULL,
    "creator_id" TEXT NOT NULL,
    "screenshot_media_ids" TEXT[],
    "note" TEXT,
    "status" "verification_request_status" NOT NULL DEFAULT 'PENDING',
    "reviewed_by_id" TEXT,
    "review_reason" TEXT,
    "reviewed_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "verification_requests_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "portfolio_settings" (
    "id" TEXT NOT NULL,
    "creator_id" TEXT NOT NULL,
    "template" TEXT NOT NULL DEFAULT 'classic',
    "theme_color" TEXT,
    "sections" JSONB NOT NULL DEFAULT '[]',
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "portfolio_settings_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "business_profiles_user_id_key" ON "business_profiles"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "creator_profiles_user_id_key" ON "creator_profiles"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "creator_profiles_username_key" ON "creator_profiles"("username");

-- CreateIndex
CREATE INDEX "creator_profiles_city_id_idx" ON "creator_profiles"("city_id");

-- CreateIndex
CREATE INDEX "creator_profiles_verification_status_idx" ON "creator_profiles"("verification_status");

-- CreateIndex
CREATE INDEX "creator_profiles_total_followers_idx" ON "creator_profiles"("total_followers");

-- CreateIndex
CREATE INDEX "creator_profiles_status_idx" ON "creator_profiles"("status");

-- CreateIndex
CREATE INDEX "creator_profiles_avatar_media_id_idx" ON "creator_profiles"("avatar_media_id");

-- CreateIndex
CREATE INDEX "creator_profiles_cover_media_id_idx" ON "creator_profiles"("cover_media_id");

-- CreateIndex
CREATE INDEX "creator_profiles_languages_idx" ON "creator_profiles" USING GIN ("languages");

-- CreateIndex
CREATE UNIQUE INDEX "creator_platforms_creator_id_platform_handle_key" ON "creator_platforms"("creator_id", "platform", "handle");

-- CreateIndex
CREATE INDEX "creator_profile_types_creator_type_id_idx" ON "creator_profile_types"("creator_type_id");

-- CreateIndex
CREATE INDEX "creator_profile_categories_category_id_idx" ON "creator_profile_categories"("category_id");

-- CreateIndex
CREATE INDEX "creator_rates_creator_id_idx" ON "creator_rates"("creator_id");

-- CreateIndex
CREATE INDEX "creator_samples_creator_id_idx" ON "creator_samples"("creator_id");

-- CreateIndex
CREATE INDEX "creator_samples_media_id_idx" ON "creator_samples"("media_id");

-- CreateIndex
CREATE UNIQUE INDEX "creator_payout_details_creator_id_key" ON "creator_payout_details"("creator_id");

-- CreateIndex
CREATE INDEX "verification_requests_creator_id_status_idx" ON "verification_requests"("creator_id", "status");

-- CreateIndex
CREATE INDEX "verification_requests_status_idx" ON "verification_requests"("status");

-- CreateIndex
CREATE INDEX "verification_requests_reviewed_by_id_idx" ON "verification_requests"("reviewed_by_id");

-- CreateIndex
CREATE UNIQUE INDEX "portfolio_settings_creator_id_key" ON "portfolio_settings"("creator_id");

-- AddForeignKey
ALTER TABLE "business_profiles" ADD CONSTRAINT "business_profiles_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "creator_profiles" ADD CONSTRAINT "creator_profiles_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "creator_profiles" ADD CONSTRAINT "creator_profiles_avatar_media_id_fkey" FOREIGN KEY ("avatar_media_id") REFERENCES "media_files"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "creator_profiles" ADD CONSTRAINT "creator_profiles_cover_media_id_fkey" FOREIGN KEY ("cover_media_id") REFERENCES "media_files"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "creator_profiles" ADD CONSTRAINT "creator_profiles_city_id_fkey" FOREIGN KEY ("city_id") REFERENCES "cities"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "creator_platforms" ADD CONSTRAINT "creator_platforms_creator_id_fkey" FOREIGN KEY ("creator_id") REFERENCES "creator_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "creator_profile_types" ADD CONSTRAINT "creator_profile_types_creator_id_fkey" FOREIGN KEY ("creator_id") REFERENCES "creator_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "creator_profile_types" ADD CONSTRAINT "creator_profile_types_creator_type_id_fkey" FOREIGN KEY ("creator_type_id") REFERENCES "creator_types"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "creator_profile_categories" ADD CONSTRAINT "creator_profile_categories_creator_id_fkey" FOREIGN KEY ("creator_id") REFERENCES "creator_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "creator_profile_categories" ADD CONSTRAINT "creator_profile_categories_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "creator_rates" ADD CONSTRAINT "creator_rates_creator_id_fkey" FOREIGN KEY ("creator_id") REFERENCES "creator_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "creator_samples" ADD CONSTRAINT "creator_samples_creator_id_fkey" FOREIGN KEY ("creator_id") REFERENCES "creator_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "creator_samples" ADD CONSTRAINT "creator_samples_media_id_fkey" FOREIGN KEY ("media_id") REFERENCES "media_files"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "creator_payout_details" ADD CONSTRAINT "creator_payout_details_creator_id_fkey" FOREIGN KEY ("creator_id") REFERENCES "creator_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "verification_requests" ADD CONSTRAINT "verification_requests_creator_id_fkey" FOREIGN KEY ("creator_id") REFERENCES "creator_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "verification_requests" ADD CONSTRAINT "verification_requests_reviewed_by_id_fkey" FOREIGN KEY ("reviewed_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "portfolio_settings" ADD CONSTRAINT "portfolio_settings_creator_id_fkey" FOREIGN KEY ("creator_id") REFERENCES "creator_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;
