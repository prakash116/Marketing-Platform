/*
  Warnings:

  - You are about to drop the column `role` on the `users` table. All the data in the column will be lost.

*/
-- DropIndex
DROP INDEX "users_role_idx";

-- AlterTable
ALTER TABLE "users" DROP COLUMN "role",
ADD COLUMN     "active_role" "user_role",
ADD COLUMN     "last_login_at" TIMESTAMPTZ(3),
ADD COLUMN     "roles" "user_role"[] DEFAULT ARRAY[]::"user_role"[];
