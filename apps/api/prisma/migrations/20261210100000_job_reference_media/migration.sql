-- AlterTable
ALTER TABLE "jobs" ADD COLUMN     "reference_media_ids" TEXT[] DEFAULT ARRAY[]::TEXT[];

