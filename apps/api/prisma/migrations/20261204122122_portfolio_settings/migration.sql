/*
  Warnings:

  - You are about to drop the column `theme_color` on the `portfolio_settings` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "portfolio_settings" DROP COLUMN "theme_color",
ADD COLUMN     "show_client_names" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "show_follower_counts" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "theme_accent" TEXT NOT NULL DEFAULT 'primary';

-- Backfill: every creator gets a settings row. Sections stay [] so the API falls back to the
-- default order (see normalizeSections in @aurevia/shared); nothing per-creator is guessed here.
INSERT INTO "portfolio_settings" ("id", "creator_id", "sections", "updated_at")
SELECT
  'ps_' || substr(md5(random()::text || c."id"), 1, 20),
  c."id",
  '[]'::jsonb,
  CURRENT_TIMESTAMP
FROM "creator_profiles" c
WHERE NOT EXISTS (SELECT 1 FROM "portfolio_settings" p WHERE p."creator_id" = c."id");
