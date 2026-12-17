import { ConflictException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AiFixService } from '../ai/ai-fix.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { ProjectsService } from '../projects/projects.service.js';
import { calculateContentHash } from '../projects/project-files.utils.js';
import { FixesService } from './fixes.service.js';

describe('FixesService', () => {
  const source = 'const value: any = 1;';
  const originalHash = calculateContentHash(source);
  const prisma = {
    finding: { findFirst: vi.fn() },
    projectFile: { findUnique: vi.fn(), updateMany: vi.fn() },
    snapshotFile: { findUnique: vi.fn() },
    fixProposal: {
      create: vi.fn(),
      findFirst: vi.fn(),
      updateMany: vi.fn(),
    },
    $transaction: vi.fn(),
  };
  const projectsService = { findOne: vi.fn() };
  const aiFixService = { generateFix: vi.fn() };
  let service: FixesService;

  const finding = {
    id: 'finding-1',
    reviewId: 'review-1',
    title: 'Avoid any',
    description: 'The any type removes type checking.',
    severity: 'LOW',
    category: 'MAINTAINABILITY',
    filePath: 'src/example.ts',
    startLine: 1,
    endLine: 1,
    evidence: source,
    suggestion: 'Use a concrete type.',
    review: {
      job: {
        snapshot: {
          files: [
            {
              path: 'src/example.ts',
              content: source,
              contentHash: originalHash,
              language: 'typescript',
            },
          ],
        },
      },
    },
  };

  beforeEach(() => {
    vi.clearAllMocks();
    prisma.$transaction.mockReset();
    service = new FixesService(
      prisma as unknown as PrismaService,
      projectsService as unknown as ProjectsService,
      aiFixService as unknown as AiFixService,
    );
    projectsService.findOne.mockResolvedValue({ id: 'project-1' });
    prisma.finding.findFirst.mockResolvedValue(finding);
    prisma.projectFile.findUnique.mockResolvedValue({
      id: 'file-1',
      contentHash: originalHash,
    });
    aiFixService.generateFix.mockResolvedValue({
      explanation: 'A concrete type restores type checking.',
      impact: 'Invalid assignments can be caught earlier.',
      instructions: 'Replace any with number.',
      changeSummary: 'Updated the annotation.',
      correctedContent: 'const value: number = 1;',
    });
    prisma.fixProposal.create.mockResolvedValue({ id: 'proposal-1' });
  });

  it('creates a proposal from the immutable snapshot without modifying the live file', async () => {
    await expect(
      service.createProposal('user-1', 'project-1', 'review-1', 'finding-1'),
    ).resolves.toEqual({ id: 'proposal-1' });

    expect(aiFixService.generateFix).toHaveBeenCalledOnce();
    expect(prisma.fixProposal.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        findingId: 'finding-1',
        originalHash,
        originalContent: source,
        proposedContent: 'const value: number = 1;',
      }),
    });
    expect(prisma.projectFile.updateMany).not.toHaveBeenCalled();
  });

  it('blocks proposal generation when the live file differs from the review snapshot', async () => {
    prisma.projectFile.findUnique.mockResolvedValue({
      id: 'file-1',
      contentHash: 'b'.repeat(64),
    });

    await expect(
      service.createProposal('user-1', 'project-1', 'review-1', 'finding-1'),
    ).rejects.toThrow(ConflictException);

    expect(aiFixService.generateFix).not.toHaveBeenCalled();
    expect(prisma.fixProposal.create).not.toHaveBeenCalled();
  });

  it('marks a proposal stale and refuses to overwrite a changed live file', async () => {
    prisma.fixProposal.findFirst.mockResolvedValue({
      id: 'proposal-1',
      status: 'PENDING',
      filePath: 'src/example.ts',
      originalHash,
      originalContent: source,
      proposedContent: 'const value: number = 1;',
      finding: {
        review: { job: { snapshotId: 'snapshot-1' } },
      },
    });
    prisma.snapshotFile.findUnique.mockResolvedValue({
      contentHash: originalHash,
      content: source,
    });

    const transaction = {
      projectFile: {
        findUnique: vi.fn().mockResolvedValue({
          id: 'file-1',
          sizeBytes: source.length,
          contentHash: 'b'.repeat(64),
        }),
        aggregate: vi.fn(),
        updateMany: vi.fn(),
      },
      fixProposal: { updateMany: vi.fn() },
    };
    prisma.$transaction.mockImplementation(
      async (callback: (tx: typeof transaction) => Promise<unknown>) =>
        callback(transaction),
    );
    prisma.fixProposal.updateMany.mockResolvedValue({ count: 1 });

    await expect(
      service.applyProposal('user-1', 'project-1', 'proposal-1'),
    ).rejects.toThrow(ConflictException);

    expect(transaction.projectFile.updateMany).not.toHaveBeenCalled();
    expect(prisma.fixProposal.updateMany).toHaveBeenCalledWith({
      where: { id: 'proposal-1', status: 'PENDING' },
      data: { status: 'STALE' },
    });
  });
});
