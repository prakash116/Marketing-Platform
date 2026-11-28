-- Separate migration: Postgres only allows using a new enum value after it is committed.

-- CreateEnum
CREATE TYPE "media_purpose" AS ENUM ('AVATAR', 'COVER', 'SAMPLE', 'VERIFICATION');

-- AlterEnum
ALTER TYPE "media_status" ADD VALUE 'UPLOADING' BEFORE 'PENDING';
