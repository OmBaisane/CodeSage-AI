import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import type { Prisma } from '../generated/prisma/client.js';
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
  private lastStaleRecoveryAt = 0;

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
    filters: {
      search?: string;
      status?: 'COMPLETED' | 'PARTIAL';
      severity?: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW' | 'INFO';
      from?: string;
      to?: string;
    } = {},
  ) {
    await this.projectsService.findOne(userId, projectId);

    if (
      !Number.isInteger(page) ||
      page < 1 ||
      page > 10_000 ||
      !Number.isInteger(limit) ||
      limit < 1
    ) {
      throw new BadRequestException('Invalid pagination parameters.');
    }

    const validStatuses = ['COMPLETED', 'PARTIAL'];
    const validSeverities = ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW', 'INFO'];

    if (filters.status && !validStatuses.includes(filters.status)) {
      throw new BadRequestException('Invalid review status.');
    }

    if (filters.severity && !validSeverities.includes(filters.severity)) {
      throw new BadRequestException('Invalid finding severity.');
    }

    const from = filters.from ? new Date(filters.from) : undefined;
    const to = filters.to ? new Date(filters.to) : undefined;

    if (
      (from && Number.isNaN(from.getTime())) ||
      (to && Number.isNaN(to.getTime())) ||
      (from && to && from > to)
    ) {
      throw new BadRequestException('Invalid date range.');
    }

    if (filters.search !== undefined && filters.search.length > 200) {
      throw new BadRequestException(
        'Search query must not exceed 200 characters.',
      );
    }

    const pageSize = Math.min(limit, 50);
    const skip = (page - 1) * pageSize;
    const search = filters.search?.trim();

    const where: Prisma.ReviewWhereInput = {
      job: {
        snapshot: {
          projectId,
        },
      },
      ...(filters.status ? { status: filters.status } : {}),
      ...(filters.severity
        ? {
            findings: {
              some: {
                severity: filters.severity as
                  'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW' | 'INFO',
              },
            },
          }
        : {}),
      ...(search
        ? {
            OR: [
              { summary: { contains: search, mode: 'insensitive' as const } },
              { model: { contains: search, mode: 'insensitive' as const } },
              {
                findings: {
                  some: {
                    OR: [
                      {
                        title: {
                          contains: search,
                          mode: 'insensitive' as const,
                        },
                      },
                      {
                        description: {
                          contains: search,
                          mode: 'insensitive' as const,
                        },
                      },
                      {
                        filePath: {
                          contains: search,
                          mode: 'insensitive' as const,
                        },
                      },
                    ],
                  },
                },
              },
            ],
          }
        : {}),
      ...(from || to
        ? {
            createdAt: {
              ...(from ? { gte: from } : {}),
              ...(to ? { lte: to } : {}),
            },
          }
        : {}),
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

  async getReviewInsights(userId: string, projectId: string) {
    await this.projectsService.findOne(userId, projectId);

    const reviews = await this.prisma.review.findMany({
      where: {
        job: {
          snapshot: {
            projectId,
          },
        },
      },
      select: {
        status: true,
        findings: {
          select: {
            severity: true,
          },
        },
      },
    });

    const severityBreakdown = {
      CRITICAL: 0,
      HIGH: 0,
      MEDIUM: 0,
      LOW: 0,
      INFO: 0,
    };

    let totalFindings = 0;
    let completed = 0;
    let partial = 0;

    for (const review of reviews) {
      if (review.status === 'COMPLETED') completed++;
      if (review.status === 'PARTIAL') partial++;

      for (const finding of review.findings) {
        severityBreakdown[finding.severity]++;
        totalFindings++;
      }
    }

    return {
      totalReviews: reviews.length,
      completedReviews: completed,
      partialReviews: partial,
      totalFindings,
      averageFindingsPerReview:
        reviews.length > 0
          ? Number((totalFindings / reviews.length).toFixed(2))
          : 0,
      severityBreakdown,
    };
  }

  async compareReviews(userId: string, projectId: string, reviewIds: string[]) {
    await this.projectsService.findOne(userId, projectId);

    const uniqueIds = [...new Set(reviewIds)];

    if (uniqueIds.length !== 2 || uniqueIds.some((id) => !id)) {
      throw new BadRequestException(
        'Exactly two distinct review IDs are required.',
      );
    }

    const reviews = await this.prisma.review.findMany({
      where: {
        id: { in: uniqueIds },
        job: {
          snapshot: {
            projectId,
          },
        },
      },
      include: {
        findings: {
          select: {
            id: true,
            severity: true,
            category: true,
            title: true,
            filePath: true,
          },
        },
        validationResults: {
          select: {
            checkName: true,
            status: true,
          },
        },
      },
      orderBy: {
        createdAt: 'asc',
      },
    });

    if (reviews.length !== 2) {
      throw new BadRequestException(
        'Both reviews must exist in the selected project.',
      );
    }

    const summarize = (review: (typeof reviews)[number]) => {
      const severityBreakdown = {
        CRITICAL: 0,
        HIGH: 0,
        MEDIUM: 0,
        LOW: 0,
        INFO: 0,
      };

      for (const finding of review.findings) {
        severityBreakdown[finding.severity]++;
      }

      return {
        id: review.id,
        status: review.status,
        createdAt: review.createdAt,
        summary: review.summary,
        findingCount: review.findings.length,
        severityBreakdown,
        validationResults: review.validationResults,
      };
    };

    const [previous, current] = reviews.map(summarize);

    return {
      previous,
      current,
      difference: {
        findingCount: current.findingCount - previous.findingCount,
        severityBreakdown: {
          CRITICAL:
            current.severityBreakdown.CRITICAL -
            previous.severityBreakdown.CRITICAL,
          HIGH:
            current.severityBreakdown.HIGH - previous.severityBreakdown.HIGH,
          MEDIUM:
            current.severityBreakdown.MEDIUM -
            previous.severityBreakdown.MEDIUM,
          LOW: current.severityBreakdown.LOW - previous.severityBreakdown.LOW,
          INFO:
            current.severityBreakdown.INFO - previous.severityBreakdown.INFO,
        },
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

  async recoverStaleReviewJobs() {
    const now = Date.now();

    // The worker polls every few seconds; run this maintenance query at most
    // once per minute rather than adding a database query to every poll.
    if (now - this.lastStaleRecoveryAt < 60_000) {
      return 0;
    }

    // Reviews normally finish well within this window. If the server process
    // stops mid-review, make the job eligible for the existing retry flow.
    const staleBefore = new Date(now - 30 * 60 * 1000);
    const result = await this.prisma.reviewJob.updateMany({
      where: {
        status: 'PROCESSING',
        updatedAt: { lt: staleBefore },
      },
      data: {
        status: 'QUEUED',
        startedAt: null,
        finishedAt: null,
        errorCode: 'WORKER_RECOVERED',
      },
    });

    this.lastStaleRecoveryAt = now;

    if (result.count > 0) {
      this.logger.warn(`Recovered ${result.count} stale review job(s).`);
    }

    return result.count;
  }

  async processNextQueuedReview() {
    await this.recoverStaleReviewJobs();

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
        `Review job ${jobId} failed: ${errorName}: ${
          error instanceof Error ? error.message : String(error)
        }. ${shouldRetry ? 'Retrying.' : 'No retries remaining.'}`,
        error instanceof Error ? error.stack : undefined,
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
