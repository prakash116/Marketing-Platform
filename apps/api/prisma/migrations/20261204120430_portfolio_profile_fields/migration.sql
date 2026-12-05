-- CreateEnum
CREATE TYPE "availability" AS ENUM ('OPEN', 'BUSY', 'NOT_AVAILABLE');

-- CreateEnum
CREATE TYPE "work_mode" AS ENUM ('REMOTE', 'ON_SITE', 'TRAVEL');

-- AlterTable
ALTER TABLE "creator_profiles" ADD COLUMN     "audience" JSONB,
ADD COLUMN     "availability" "availability" NOT NULL DEFAULT 'OPEN',
ADD COLUMN     "available_from" DATE,
ADD COLUMN     "headline" VARCHAR(80),
ADD COLUMN     "work_modes" "work_mode"[] DEFAULT ARRAY[]::"work_mode"[],
ALTER COLUMN "bio" SET DATA TYPE VARCHAR(1000);
