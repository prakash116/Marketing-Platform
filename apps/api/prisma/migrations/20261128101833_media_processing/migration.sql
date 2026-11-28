

-- AlterTable
ALTER TABLE "media_files" ADD COLUMN     "error" TEXT,
ADD COLUMN     "is_private" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "purpose" "media_purpose",
ADD COLUMN     "variants" JSONB,
ALTER COLUMN "status" SET DEFAULT 'UPLOADING';
