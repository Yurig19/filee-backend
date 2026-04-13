-- CreateEnum
CREATE TYPE "UserStatus" AS ENUM ('ACTIVE', 'INACTIVE', 'PENDING', 'BLOCKED');

-- AlterTable
ALTER TABLE "roles" ADD COLUMN     "status" "UserStatus" NOT NULL DEFAULT 'ACTIVE';
