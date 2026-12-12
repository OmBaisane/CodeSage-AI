import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHash } from 'node:crypto';
import {
  calculateContentHash,
  getFileSize,
} from '../projects/project-files.utils.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { ProjectsService } from '../projects/projects.service.js';
import { AiReviewService } from '../ai/ai-review.service.js';

@Injectable()
export class ReviewsService {
  private readonly logger = new Logger(ReviewsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly projectsService: ProjectsService,
    private readonly aiReviewService: AiReviewService,
    private readonly configService: ConfigService,
  ) {}

  async getReviewHistory(
    userId: string,
    projectId: string,
    page = 1,
    limit = 10,
  ) {
    await this.projectsService.findOne(userId, projectId);

    if (
      !Number.isInteger(page) ||
      page < 1 ||
      !Number.isInteger(limit) ||
      limit < 1
    ) {
      throw new BadRequestException('Invalid pagination parameters.');
    }

    const pageSize = Math.min(limit, 50);
    const skip = (page - 1) * pageSize;

    const where = {
      job: {
        snapshot: {
          projectId,
        },
      },
    };

    const [reviews, total] = await this.prisma.$transaction([
      this.prisma.review.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: pageSize,
        select: {
          id: true,
          status: true,
          summary: true,
          model: true,
          createdAt: true,
          job: {
            select: {
              id: true,
              status: true,
              attempts: true,
              createdAt: true,
              finishedAt: true,
            },
          },
          _count: {
            select: {
              findings: true,
            },
          },
        },
      }),
      this.prisma.review.count({ where }),
    ]);

    return {
      data: reviews,
      pagination: {
        page,
        limit: pageSize,
        total,
        totalPages: Math.ceil(total / pageSize),
      },
    };
  }

  async getReview(userId: string, projectId: string, reviewId: string) {
    await this.projectsService.findOne(userId, projectId);

    const review = await this.prisma.review.findFirst({
      where: {
        id: reviewId,
        job: {
          snapshot: {
            projectId,
          },
        },
      },
      include: {
        findings: {
          orderBy: [{ severity: 'asc' }, { createdAt: 'asc' }],
        },
        validationResults: true,
        job: {
          select: {
            id: true,
            status: true,
            attempts: true,
            createdAt: true,
            finishedAt: true,
          },
        },
      },
    });

    if (!review) {
      throw new BadRequestException('Review not found.');
    }

    return review;
  }

  async getReviewJob(userId: string, projectId: string, jobId: string) {
    await this.projectsService.findOne(userId, projectId);

    const job = await this.prisma.reviewJob.findFirst({
      where: {
        id: jobId,
        snapshot: {
          projectId,
        },
      },
      include: {
        review: {
          include: {
            findings: {
              orderBy: [{ severity: 'asc' }, { createdAt: 'asc' }],
            },
            validationResults: true,
          },
        },
      },
    });

    if (!job) {
      throw new BadRequestException('Review job not found.');
    }

    return {
      id: job.id,
      status: job.status,
      attempts: job.attempts,
      errorCode: job.errorCode,
      createdAt: job.createdAt,
      startedAt: job.startedAt,
      finishedAt: job.finishedAt,
      review: job.review,
    };
  }

  async createReview(userId: string, projectId: string) {
    await this.projectsService.findOne(userId, projectId);

    const files = await this.prisma.projectFile.findMany({
      where: { projectId },
      orderBy: { path: 'asc' },
      select: {
        path: true,
        content: true,
        contentHash: true,
        language: true,
        sizeBytes: true,
      },
    });

    if (files.length === 0) {
      throw new BadRequestException('Cannot review an empty project.');
    }

    const totalBytes = files.reduce((total, file) => total + file.sizeBytes, 0);

    const sourceHash = createHash('sha256')
      .update(
        files.map((file) => `${file.path}:${file.contentHash}`).join('\n'),
      )
      .digest('hex');

    const result = await this.prisma.$transaction(async (transaction) => {
      const snapshot = await transaction.reviewSnapshot.create({
        data: {
          projectId,
          sourceHash,
          fileCount: files.length,
          totalBytes,
          files: {
            create: files.map((file) => ({
              path: file.path,
              content: file.content,
              contentHash: file.contentHash,
              language: file.language,
              sizeBytes: file.sizeBytes,
            })),
          },
        },
      });

      const job = await transaction.reviewJob.create({
        data: {
          snapshotId: snapshot.id,
        },
        select: {
          id: true,
          snapshotId: true,
          status: true,
          attempts: true,
          createdAt: true,
        },
      });

      return { snapshot, job };
    });

    return {
      message: 'Review queued successfully.',
      job: result.job,
      snapshot: {
        id: result.snapshot.id,
        sourceHash: result.snapshot.sourceHash,
        fileCount: result.snapshot.fileCount,
        totalBytes: result.snapshot.totalBytes,
      },
    };
  }

  async processNextQueuedReview() {
    const job = await this.prisma.reviewJob.findFirst({
      where: { status: 'QUEUED' },
      orderBy: { createdAt: 'asc' },
      select: { id: true },
    });

    if (!job) {
      return { status: 'IDLE' };
    }

    return this.processReview(job.id);
  }

  async processReview(jobId: string) {
    const claimed = await this.prisma.reviewJob.updateMany({
      where: {
        id: jobId,
        status: 'QUEUED',
      },
      data: {
        status: 'PROCESSING',
        attempts: { increment: 1 },
        startedAt: new Date(),
        errorCode: null,
      },
    });

    if (claimed.count !== 1) {
      return { status: 'SKIPPED' };
    }

    try {
      const job = await this.prisma.reviewJob.findUnique({
        where: { id: jobId },
        include: {
          snapshot: {
            include: {
              files: {
                orderBy: { path: 'asc' },
                select: {
                  path: true,
                  content: true,
                  contentHash: true,
                  language: true,
                  sizeBytes: true,
                },
              },
            },
          },
        },
      });

      if (!job || job.snapshot.files.length === 0) {
        throw new Error('Review snapshot is missing or empty.');
      }

      const snapshot = job.snapshot;
      const snapshotFiles = snapshot.files;

      const analysis = await this.aiReviewService.analyzeFiles(snapshotFiles);

      // 1. Snapshot integrity validation

      const uniquePaths = new Set(snapshotFiles.map((file) => file.path));

      const calculatedTotalBytes = snapshotFiles.reduce(
        (total, file) => total + getFileSize(file.content),
        0,
      );

      const calculatedSourceHash = createHash('sha256')
        .update(
          snapshotFiles
            .map((file) => `${file.path}:${calculateContentHash(file.content)}`)
            .join('\n'),
        )
        .digest('hex');

      const snapshotValid =
        uniquePaths.size === snapshotFiles.length &&
        snapshot.fileCount === snapshotFiles.length &&
        snapshot.totalBytes === calculatedTotalBytes &&
        snapshot.sourceHash === calculatedSourceHash &&
        snapshotFiles.every(
          (file) =>
            calculateContentHash(file.content) === file.contentHash &&
            getFileSize(file.content) === file.sizeBytes,
        );

      // 2. AI finding reference validation

      const fileMap = new Map(snapshotFiles.map((file) => [file.path, file]));

      const findingsValid = analysis.findings.every((finding) => {
        const file = fileMap.get(finding.filePath);

        if (!file) {
          return false;
        }

        const totalLines = file.content.split('\n').length;

        return (
          (finding.startLine === null || finding.startLine <= totalLines) &&
          (finding.endLine === null || finding.endLine <= totalLines) &&
          (finding.startLine === null ||
            finding.endLine === null ||
            finding.endLine >= finding.startLine)
        );
      });

      const validationResults = [
        {
          checkName: 'SNAPSHOT_INTEGRITY',
          status: snapshotValid ? 'PASSED' : 'FAILED',
          message: snapshotValid
            ? 'All snapshot files passed integrity checks.'
            : 'Snapshot metadata, file paths, hashes or sizes are inconsistent.',
        },
        {
          checkName: 'FINDING_REFERENCES',
          status: findingsValid ? 'PASSED' : 'FAILED',
          message: findingsValid
            ? 'All findings reference valid files and line ranges.'
            : 'Some findings reference missing files or invalid line ranges.',
        },
      ] as const;

      const reviewStatus =
        snapshotValid && findingsValid ? 'COMPLETED' : 'PARTIAL';

      const model = this.configService.get<string>('GROQ_MODEL', 'unknown');

      // 3. Persist review and validation results atomically

      const review = await this.prisma.$transaction(async (transaction) => {
        const createdReview = await transaction.review.create({
          data: {
            jobId,
            status: reviewStatus,
            summary: analysis.summary,
            model,
            findings: {
              create: analysis.findings,
            },
            validationResults: {
              create: validationResults.map((result) => ({
                checkName: result.checkName,
                status: result.status,
                message: result.message,
              })),
            },
          },
          include: {
            findings: true,
            validationResults: true,
          },
        });

        await transaction.reviewJob.update({
          where: { id: jobId },
          data: {
            status: 'COMPLETED',
            finishedAt: new Date(),
            errorCode: null,
          },
        });

        return createdReview;
      });

      return {
        status: 'COMPLETED',
        reviewId: review.id,
        reviewStatus: review.status,
        findingCount: review.findings.length,
        validationResults: review.validationResults,
      };
    } catch (error) {
      const errorName = error instanceof Error ? error.name : 'UnknownError';

      const maxRetries = this.configService.get<number>('AI_MAX_RETRIES', 2);

      const currentJob = await this.prisma.reviewJob.findUnique({
        where: { id: jobId },
        select: { attempts: true },
      });

      const shouldRetry =
        currentJob !== null && currentJob.attempts <= maxRetries;

      this.logger.error(
        `Review job ${jobId} failed: ${errorName}. ${
          shouldRetry ? 'Retrying.' : 'No retries remaining.'
        }`,
      );

      await this.prisma.reviewJob.update({
        where: { id: jobId },
        data: shouldRetry
          ? {
              status: 'QUEUED',
              startedAt: null,
              finishedAt: null,
              errorCode: 'AI_REVIEW_FAILED',
            }
          : {
              status: 'FAILED',
              finishedAt: new Date(),
              errorCode: 'AI_REVIEW_FAILED',
            },
      });

      return {
        status: shouldRetry ? 'RETRY_QUEUED' : 'FAILED',
      };
    }
  }
}
