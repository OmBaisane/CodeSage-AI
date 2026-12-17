-- CreateEnum
CREATE TYPE "FixProposalStatus" AS ENUM ('PENDING', 'APPLIED', 'REJECTED', 'STALE');

-- CreateTable
CREATE TABLE "FixProposal" (
    "id" UUID NOT NULL,
    "findingId" UUID NOT NULL,
    "filePath" VARCHAR(500) NOT NULL,
    "originalHash" VARCHAR(64) NOT NULL,
    "originalContent" TEXT NOT NULL,
    "proposedContent" TEXT NOT NULL,
    "explanation" TEXT NOT NULL,
    "impact" TEXT NOT NULL,
    "instructions" TEXT NOT NULL,
    "changeSummary" TEXT NOT NULL,
    "status" "FixProposalStatus" NOT NULL DEFAULT 'PENDING',
    "appliedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FixProposal_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "FixProposal_findingId_createdAt_idx" ON "FixProposal"("findingId", "createdAt");
CREATE INDEX "FixProposal_status_createdAt_idx" ON "FixProposal"("status", "createdAt");

-- AddForeignKey
ALTER TABLE "FixProposal" ADD CONSTRAINT "FixProposal_findingId_fkey" FOREIGN KEY ("findingId") REFERENCES "Finding"("id") ON DELETE CASCADE ON UPDATE CASCADE;
