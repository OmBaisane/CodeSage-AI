import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';
import { AiFixService } from '../ai/ai-fix.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import {
  calculateContentHash,
  detectLanguage,
  getFileSize,
  MAX_FILE_SIZE,
  MAX_PROJECT_SIZE,
  validateFileContent,
} from '../projects/project-files.utils.js';
import { ProjectsService } from '../projects/projects.service.js';

const MAX_FIX_SOURCE_CHARACTERS = 24_000;

@Injectable()
export class FixesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly projectsService: ProjectsService,
    private readonly aiFixService: AiFixService,
  ) {}

  private async runSerializableTransaction<T>(
    operation: (transaction: Prisma.TransactionClient) => Promise<T>,
  ): Promise<T> {
    const maxAttempts = 3;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        return await this.prisma.$transaction(operation, {
          isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
        });
      } catch (error) {
        const isSerializationConflict =
          error instanceof Prisma.PrismaClientKnownRequestError &&
          error.code === 'P2034';

        if (!isSerializationConflict || attempt === maxAttempts) {
          throw error;
        }

        await new Promise((resolve) => setTimeout(resolve, attempt * 50));
      }
    }

    throw new Error('Transaction retry limit exceeded.');
  }

  async getLatestProposal(
    userId: string,
    projectId: string,
    reviewId: string,
    findingId: string,
  ) {
    await this.projectsService.findOne(userId, projectId);

    const finding = await this.prisma.finding.findFirst({
      where: {
        id: findingId,
        reviewId,
        review: { job: { snapshot: { projectId } } },
      },
      select: { id: true },
    });

    if (!finding) {
      throw new NotFoundException('Review finding not found.');
    }

    return this.prisma.fixProposal.findFirst({
      where: { findingId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async createProposal(
    userId: string,
    projectId: string,
    reviewId: string,
    findingId: string,
  ) {
    await this.projectsService.findOne(userId, projectId);

    const finding = await this.prisma.finding.findFirst({
      where: {
        id: findingId,
        reviewId,
        review: { job: { snapshot: { projectId } } },
      },
      include: {
        review: {
          include: {
            job: {
              include: {
                snapshot: { include: { files: true } },
              },
            },
          },
        },
      },
    });

    if (!finding) {
      throw new NotFoundException('Review finding not found.');
    }

    const snapshotFile = finding.review.job.snapshot.files.find(
      (file) => file.path === finding.filePath,
    );

    if (!snapshotFile) {
      throw new ConflictException(
        'The finding source is missing from its review snapshot.',
      );
    }

    if (
      calculateContentHash(snapshotFile.content) !== snapshotFile.contentHash
    ) {
      throw new ConflictException(
        'The review snapshot failed its integrity check.',
      );
    }

    if (snapshotFile.content.length > MAX_FIX_SOURCE_CHARACTERS) {
      throw new BadRequestException(
        'This file is too large for a reliable complete-file AI fix. Use the finding guidance to edit it manually or split the file, then run a fresh review.',
      );
    }

    const liveFile = await this.prisma.projectFile.findUnique({
      where: {
        projectId_path: {
          projectId,
          path: finding.filePath,
        },
      },
      select: { id: true, contentHash: true },
    });

    if (!liveFile || liveFile.contentHash !== snapshotFile.contentHash) {
      throw new ConflictException(
        'This file changed after the review. Run a fresh review before generating a fix.',
      );
    }

    const generated = await this.aiFixService.generateFix({
      filePath: snapshotFile.path,
      language: snapshotFile.language,
      source: snapshotFile.content,
      title: finding.title,
      description: finding.description,
      severity: finding.severity,
      category: finding.category,
      evidence: finding.evidence,
      suggestion: finding.suggestion,
      startLine: finding.startLine,
      endLine: finding.endLine,
    });

    let sizeBytes: number;

    try {
      sizeBytes = validateFileContent(generated.correctedContent);
    } catch (error) {
      throw new BadRequestException(
        error instanceof Error
          ? error.message
          : 'AI generated invalid file content.',
      );
    }

    if (sizeBytes > MAX_FILE_SIZE) {
      throw new BadRequestException(
        'The proposed file exceeds the 1 MB file limit.',
      );
    }

    if (generated.correctedContent === snapshotFile.content) {
      throw new BadRequestException(
        'The assistant could not produce a confident code change for this finding.',
      );
    }

    const latestLiveFile = await this.prisma.projectFile.findUnique({
      where: {
        projectId_path: {
          projectId,
          path: finding.filePath,
        },
      },
      select: { contentHash: true },
    });

    if (
      !latestLiveFile ||
      latestLiveFile.contentHash !== snapshotFile.contentHash
    ) {
      throw new ConflictException(
        'This file changed while the AI proposal was being generated. Run a fresh review before trying again.',
      );
    }

    return this.prisma.fixProposal.create({
      data: {
        findingId,
        filePath: finding.filePath,
        originalHash: snapshotFile.contentHash,
        originalContent: snapshotFile.content,
        proposedContent: generated.correctedContent,
        explanation: generated.explanation,
        impact: generated.impact,
        instructions: generated.instructions,
        changeSummary: generated.changeSummary,
      },
    });
  }

  async applyProposal(userId: string, projectId: string, proposalId: string) {
    await this.projectsService.findOne(userId, projectId);

    const proposal = await this.prisma.fixProposal.findFirst({
      where: {
        id: proposalId,
        finding: { review: { job: { snapshot: { projectId } } } },
      },
      include: {
        finding: {
          include: {
            review: {
              include: {
                job: { include: { snapshot: true } },
              },
            },
          },
        },
      },
    });

    if (!proposal) {
      throw new NotFoundException('Fix proposal not found.');
    }

    if (proposal.status !== 'PENDING') {
      throw new ConflictException(
        `This proposal is ${proposal.status.toLowerCase()} and cannot be applied.`,
      );
    }

    const snapshotFile = await this.prisma.snapshotFile.findUnique({
      where: {
        snapshotId_path: {
          snapshotId: proposal.finding.review.job.snapshotId,
          path: proposal.filePath,
        },
      },
      select: { contentHash: true, content: true },
    });

    if (
      !snapshotFile ||
      snapshotFile.contentHash !== proposal.originalHash ||
      calculateContentHash(snapshotFile.content) !== proposal.originalHash ||
      calculateContentHash(proposal.originalContent) !== proposal.originalHash
    ) {
      await this.prisma.fixProposal.updateMany({
        where: { id: proposalId, status: 'PENDING' },
        data: { status: 'STALE' },
      });
      throw new ConflictException(
        'The proposal no longer matches its immutable review snapshot.',
      );
    }

    const newHash = calculateContentHash(proposal.proposedContent);
    const language = detectLanguage(proposal.filePath);
    const sizeBytes = getFileSize(proposal.proposedContent);

    if (sizeBytes < 1 || sizeBytes > MAX_FILE_SIZE) {
      throw new BadRequestException(
        'The proposed file exceeds the 1 MB file limit.',
      );
    }

    try {
      const appliedFile = await this.runSerializableTransaction(
        async (transaction) => {
          const currentFile = await transaction.projectFile.findUnique({
            where: {
              projectId_path: {
                projectId,
                path: proposal.filePath,
              },
            },
            select: { id: true, sizeBytes: true, contentHash: true },
          });

          if (
            !currentFile ||
            currentFile.contentHash !== proposal.originalHash
          ) {
            throw new Error('FIX_STALE');
          }

          const projectSize = await transaction.projectFile.aggregate({
            where: { projectId },
            _sum: { sizeBytes: true },
          });
          const updatedTotalSize =
            (projectSize._sum.sizeBytes ?? 0) -
            currentFile.sizeBytes +
            sizeBytes;

          if (updatedTotalSize > MAX_PROJECT_SIZE) {
            throw new BadRequestException(
              'Total project file size cannot exceed 10 MB.',
            );
          }

          const updateResult = await transaction.projectFile.updateMany({
            where: {
              id: currentFile.id,
              projectId,
              contentHash: proposal.originalHash,
            },
            data: {
              content: proposal.proposedContent,
              contentHash: newHash,
              language,
              sizeBytes,
            },
          });

          if (updateResult.count !== 1) {
            throw new Error('FIX_STALE');
          }

          const proposalUpdate = await transaction.fixProposal.updateMany({
            where: {
              id: proposalId,
              status: 'PENDING',
              originalHash: proposal.originalHash,
            },
            data: {
              status: 'APPLIED',
              appliedAt: new Date(),
            },
          });

          if (proposalUpdate.count !== 1) {
            throw new Error('FIX_ALREADY_USED');
          }

          const updatedFile = await transaction.projectFile.findUnique({
            where: { id: currentFile.id },
            select: {
              id: true,
              projectId: true,
              path: true,
              content: true,
              language: true,
              sizeBytes: true,
              contentHash: true,
              createdAt: true,
              updatedAt: true,
            },
          });

          if (!updatedFile) {
            throw new Error('FIX_STALE');
          }

          return updatedFile;
        },
      );

      return {
        message: 'AI fix applied successfully.',
        file: appliedFile,
      };
    } catch (error) {
      if (error instanceof Error && error.message === 'FIX_STALE') {
        await this.prisma.fixProposal.updateMany({
          where: { id: proposalId, status: 'PENDING' },
          data: { status: 'STALE' },
        });
        throw new ConflictException(
          'This file changed after the proposal was generated. The fix was not applied; generate a fresh review.',
        );
      }

      if (error instanceof Error && error.message === 'FIX_ALREADY_USED') {
        throw new ConflictException('This proposal has already been used.');
      }

      throw error;
    }
  }

  async rejectProposal(userId: string, projectId: string, proposalId: string) {
    await this.projectsService.findOne(userId, projectId);

    const result = await this.prisma.fixProposal.updateMany({
      where: {
        id: proposalId,
        status: 'PENDING',
        finding: { review: { job: { snapshot: { projectId } } } },
      },
      data: { status: 'REJECTED' },
    });

    if (result.count !== 1) {
      throw new ConflictException(
        'Proposal not found or is no longer pending.',
      );
    }

    return { message: 'Fix proposal rejected.' };
  }
}
