/*
  Warnings:

  - You are about to drop the column `projectId` on the `ReviewJob` table. All the data in the column will be lost.
  - You are about to drop the column `userId` on the `ReviewJob` table. All the data in the column will be lost.

*/
-- DropForeignKey
ALTER TABLE "ReviewJob" DROP CONSTRAINT "ReviewJob_projectId_fkey";

-- DropForeignKey
ALTER TABLE "ReviewJob" DROP CONSTRAINT "ReviewJob_snapshotId_fkey";

-- DropIndex
DROP INDEX "ReviewJob_projectId_createdAt_idx";

-- DropIndex
DROP INDEX "ReviewJob_userId_status_idx";

-- AlterTable
ALTER TABLE "ReviewJob" DROP COLUMN "projectId",
DROP COLUMN "userId";

-- AddForeignKey
ALTER TABLE "ReviewJob" ADD CONSTRAINT "ReviewJob_snapshotId_fkey" FOREIGN KEY ("snapshotId") REFERENCES "ReviewSnapshot"("id") ON DELETE CASCADE ON UPDATE CASCADE;
