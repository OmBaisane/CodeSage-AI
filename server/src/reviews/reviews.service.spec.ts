import { createHash } from 'node:crypto';
import { BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AiReviewService } from '../ai/ai-review.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { ProjectsService } from '../projects/projects.service.js';
import {
  calculateContentHash,
  getFileSize,
} from '../projects/project-files.utils.js';
import { ReviewsService } from './reviews.service.js';

describe('ReviewsService', () => {
  let service: ReviewsService;

  const content = 'const value = 10;';
  const contentHash = calculateContentHash(content);

  const files = [
    {
      path: 'src/example.ts',
      content,
      contentHash,
      language: 'typescript',
      sizeBytes: getFileSize(content),
    },
  ];

  const sourceHash = createHash('sha256')
    .update(files.map((file) => `${file.path}:${file.contentHash}`).join('\n'))
    .digest('hex');

  const snapshot = {
    id: 'snapshot-1',
    sourceHash,
    fileCount: files.length,
    totalBytes: files.reduce((total, file) => total + file.sizeBytes, 0),
  };

  const prisma = {
    projectFile: {
      findMany: vi.fn(),
    },
    review: {
      findFirst: vi.fn(),
      findMany: vi.fn(),
      count: vi.fn(),
      create: vi.fn(),
    },
    reviewSnapshot: {
      create: vi.fn(),
    },
    reviewJob: {
      create: vi.fn(),
      findFirst: vi.fn(),
      findUnique: vi.fn(),
      update: vi.fn(),
      updateMany: vi.fn(),
    },
    $transaction: vi.fn(),
  };

  const projectsService = {
    findOne: vi.fn(),
  };

  const aiReviewService = {
    analyzeFiles: vi.fn(),
  };

  const configService = {
    get: vi.fn((key: string, defaultValue?: unknown) => {
      if (key === 'AI_MAX_RETRIES') return 2;
      if (key === 'GROQ_MODEL') return 'openai/gpt-oss-120b';
      return defaultValue;
    }),
  };

  const userId = 'user-1';
  const projectId = 'project-1';
  const jobId = 'job-1';

  const job = {
    id: jobId,
    snapshotId: snapshot.id,
    status: 'QUEUED',
    attempts: 0,
    createdAt: new Date(),
  };

  const validAnalysis = {
    summary: 'Review completed successfully.',
    findings: [],
  };

  const validSnapshot = {
    ...snapshot,
    files,
  };

  const createFinding = (overrides = {}) => ({
    category: 'CORRECTNESS',
    severity: 'HIGH',
    title: 'Potential incorrect value',
    description: 'This value may cause an issue.',
    filePath: 'src/example.ts',
    startLine: 1,
    endLine: 1,
    evidence: 'const value = 10;',
    suggestion: 'Verify this value.',
    ...overrides,
  });

  beforeEach(() => {
    vi.clearAllMocks();

    prisma.reviewJob.updateMany.mockResolvedValue({ count: 0 });
    projectsService.findOne.mockResolvedValue({ id: projectId });

    prisma.$transaction.mockImplementation(async (input: unknown) => {
      if (Array.isArray(input)) {
        return Promise.all(input);
      }

      return (input as (transaction: typeof prisma) => unknown)(prisma);
    });

    service = new ReviewsService(
      prisma as unknown as PrismaService,
      projectsService as unknown as ProjectsService,
      aiReviewService as unknown as AiReviewService,
      configService as unknown as ConfigService,
    );
  });

  it('rejects review creation for an empty project', async () => {
    prisma.projectFile.findMany.mockResolvedValue([]);

    await expect(service.createReview(userId, projectId)).rejects.toThrow(
      BadRequestException,
    );

    expect(prisma.reviewSnapshot.create).not.toHaveBeenCalled();
  });

  it('creates a snapshot and queues a review job', async () => {
    prisma.projectFile.findMany.mockResolvedValue(files);
    prisma.reviewSnapshot.create.mockResolvedValue(snapshot);
    prisma.reviewJob.create.mockResolvedValue(job);

    const result = await service.createReview(userId, projectId);

    expect(result.message).toBe('Review queued successfully.');
    expect(result.job).toEqual(job);
    expect(result.snapshot.fileCount).toBe(1);

    expect(prisma.reviewSnapshot.create).toHaveBeenCalledOnce();
    expect(prisma.reviewJob.create).toHaveBeenCalledOnce();
  });

  it('requeues review jobs that have been stuck in PROCESSING', async () => {
    prisma.reviewJob.updateMany.mockResolvedValue({ count: 2 });
    prisma.reviewJob.findFirst.mockResolvedValue(null);

    await expect(service.processNextQueuedReview()).resolves.toEqual({
      status: 'IDLE',
    });

    expect(prisma.reviewJob.updateMany).toHaveBeenCalledWith({
      where: {
        status: 'PROCESSING',
        updatedAt: { lt: expect.any(Date) },
      },
      data: {
        status: 'QUEUED',
        startedAt: null,
        finishedAt: null,
        errorCode: 'WORKER_RECOVERED',
      },
    });
  });

  it('returns IDLE when no queued jobs exist', async () => {
    prisma.reviewJob.findFirst.mockResolvedValue(null);

    await expect(service.processNextQueuedReview()).resolves.toEqual({
      status: 'IDLE',
    });
  });

  it('returns paginated review history for a project owner', async () => {
    const reviews = [
      {
        id: 'review-1',
        status: 'COMPLETED',
        summary: 'Review completed.',
        model: 'test-model',
        createdAt: new Date(),
        job: {
          id: jobId,
          status: 'COMPLETED',
          attempts: 1,
          createdAt: new Date(),
          finishedAt: new Date(),
        },
        _count: {
          findings: 3,
        },
      },
    ];

    prisma.review.findMany.mockResolvedValue(reviews);
    prisma.review.count.mockResolvedValue(21);

    const result = await service.getReviewHistory(userId, projectId, 2, 10);

    expect(projectsService.findOne).toHaveBeenCalledWith(userId, projectId);

    expect(prisma.review.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          job: {
            snapshot: {
              projectId,
            },
          },
        },
        orderBy: {
          createdAt: 'desc',
        },
        skip: 10,
        take: 10,
      }),
    );

    expect(prisma.review.count).toHaveBeenCalledWith({
      where: {
        job: {
          snapshot: {
            projectId,
          },
        },
      },
    });

    expect(result).toEqual({
      data: reviews,
      pagination: {
        page: 2,
        limit: 10,
        total: 21,
        totalPages: 3,
      },
    });
  });

  it('caps review history page size at 50', async () => {
    prisma.review.findMany.mockResolvedValue([]);
    prisma.review.count.mockResolvedValue(0);

    const result = await service.getReviewHistory(userId, projectId, 1, 100);

    expect(prisma.review.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        skip: 0,
        take: 50,
      }),
    );

    expect(result.pagination.limit).toBe(50);
    expect(result.pagination.totalPages).toBe(0);
  });

  it('rejects invalid review history pagination parameters', async () => {
    await expect(
      service.getReviewHistory(userId, projectId, 0, 10),
    ).rejects.toThrow(BadRequestException);

    await expect(
      service.getReviewHistory(userId, projectId, 1, 0),
    ).rejects.toThrow(BadRequestException);

    await expect(
      service.getReviewHistory(userId, projectId, 1.5, 10),
    ).rejects.toThrow(BadRequestException);

    expect(prisma.review.findMany).not.toHaveBeenCalled();
  });

  it('rejects review history pages above the maximum bound', async () => {
    await expect(
      service.getReviewHistory(userId, projectId, 10_001, 10),
    ).rejects.toThrow(BadRequestException);

    expect(prisma.review.findMany).not.toHaveBeenCalled();
  });

  it('rejects review history search queries longer than 200 characters', async () => {
    await expect(
      service.getReviewHistory(userId, projectId, 1, 10, {
        search: 'a'.repeat(201),
      }),
    ).rejects.toThrow(BadRequestException);

    expect(prisma.review.findMany).not.toHaveBeenCalled();
  });

  it('returns the review for an authenticated project owner', async () => {
    const review = {
      id: 'review-1',
      summary: 'Review completed',
      findings: [],
      validationResults: [],
    };

    prisma.review.findFirst.mockResolvedValue(review);

    await expect(
      service.getReview(userId, projectId, review.id),
    ).resolves.toEqual(review);

    expect(projectsService.findOne).toHaveBeenCalledWith(userId, projectId);
  });

  it('returns review job status with review details', async () => {
    const review = {
      id: 'review-1',
      summary: 'Review completed.',
      findings: [],
      validationResults: [],
    };

    const reviewJob = {
      id: jobId,
      status: 'COMPLETED',
      attempts: 1,
      errorCode: null,
      createdAt: new Date(),
      startedAt: new Date(),
      finishedAt: new Date(),
      review,
    };

    prisma.reviewJob.findFirst.mockResolvedValue(reviewJob);

    const result = await service.getReviewJob(userId, projectId, jobId);

    expect(projectsService.findOne).toHaveBeenCalledWith(userId, projectId);

    expect(prisma.reviewJob.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          id: jobId,
          snapshot: { projectId },
        },
      }),
    );

    expect(result.status).toBe('COMPLETED');
    expect(result.review).toEqual(review);
  });

  it('rejects review jobs that do not exist in the project', async () => {
    prisma.reviewJob.findFirst.mockResolvedValue(null);

    await expect(
      service.getReviewJob(userId, projectId, jobId),
    ).rejects.toThrow(BadRequestException);
  });

  it('rejects reviews that do not exist in the project', async () => {
    prisma.review.findFirst.mockResolvedValue(null);

    await expect(
      service.getReview(userId, projectId, 'missing-review'),
    ).rejects.toThrow(BadRequestException);
  });

  it('skips jobs that have already been claimed', async () => {
    prisma.reviewJob.updateMany.mockResolvedValue({ count: 0 });

    await expect(service.processReview(jobId)).resolves.toEqual({
      status: 'SKIPPED',
    });

    expect(aiReviewService.analyzeFiles).not.toHaveBeenCalled();
  });

  it('processes a valid snapshot and persists successful validation results', async () => {
    prisma.reviewJob.updateMany.mockResolvedValue({ count: 1 });
    prisma.reviewJob.findUnique.mockResolvedValue({
      snapshot: validSnapshot,
    });

    aiReviewService.analyzeFiles.mockResolvedValue(validAnalysis);

    prisma.review.create.mockResolvedValue({
      id: 'review-1',
      status: 'COMPLETED',
      findings: [],
      validationResults: [
        { checkName: 'SNAPSHOT_INTEGRITY', status: 'PASSED' },
        { checkName: 'FINDING_REFERENCES', status: 'PASSED' },
      ],
    });

    prisma.reviewJob.update.mockResolvedValue({});

    const result = await service.processReview(jobId);

    expect(result).toEqual(
      expect.objectContaining({
        status: 'COMPLETED',
        reviewId: 'review-1',
        reviewStatus: 'COMPLETED',
        findingCount: 0,
      }),
    );

    expect(aiReviewService.analyzeFiles).toHaveBeenCalledOnce();
    expect(prisma.review.create).toHaveBeenCalledOnce();

    const createCall = prisma.review.create.mock.calls[0][0];

    expect(createCall.data.status).toBe('COMPLETED');

    expect(createCall.data.validationResults.create).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          checkName: 'SNAPSHOT_INTEGRITY',
          status: 'PASSED',
        }),
        expect.objectContaining({
          checkName: 'FINDING_REFERENCES',
          status: 'PASSED',
        }),
      ]),
    );

    expect(prisma.reviewJob.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          status: 'COMPLETED',
        }),
      }),
    );
  });

  it('marks a review PARTIAL when snapshot integrity validation fails', async () => {
    const corruptedSnapshot = {
      ...validSnapshot,
      sourceHash: 'invalid-source-hash',
    };

    prisma.reviewJob.updateMany.mockResolvedValue({ count: 1 });
    prisma.reviewJob.findUnique.mockResolvedValue({
      snapshot: corruptedSnapshot,
    });

    aiReviewService.analyzeFiles.mockResolvedValue(validAnalysis);

    prisma.review.create.mockResolvedValue({
      id: 'review-2',
      status: 'PARTIAL',
      findings: [],
      validationResults: [
        { checkName: 'SNAPSHOT_INTEGRITY', status: 'FAILED' },
        { checkName: 'FINDING_REFERENCES', status: 'PASSED' },
      ],
    });

    prisma.reviewJob.update.mockResolvedValue({});

    const result = await service.processReview(jobId);

    expect(result).toEqual(
      expect.objectContaining({
        status: 'COMPLETED',
        reviewStatus: 'PARTIAL',
      }),
    );

    const createCall = prisma.review.create.mock.calls[0][0];

    expect(createCall.data.status).toBe('PARTIAL');

    expect(createCall.data.validationResults.create).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          checkName: 'SNAPSHOT_INTEGRITY',
          status: 'FAILED',
        }),
      ]),
    );
  });

  it('marks a review PARTIAL when an AI finding references an unknown file', async () => {
    prisma.reviewJob.updateMany.mockResolvedValue({ count: 1 });
    prisma.reviewJob.findUnique.mockResolvedValue({
      snapshot: validSnapshot,
    });

    aiReviewService.analyzeFiles.mockResolvedValue({
      summary: 'Review completed.',
      findings: [
        createFinding({
          filePath: 'src/missing.ts',
        }),
      ],
    });

    prisma.review.create.mockResolvedValue({
      id: 'review-3',
      status: 'PARTIAL',
      findings: [createFinding({ filePath: 'src/missing.ts' })],
      validationResults: [
        { checkName: 'SNAPSHOT_INTEGRITY', status: 'PASSED' },
        { checkName: 'FINDING_REFERENCES', status: 'FAILED' },
      ],
    });

    prisma.reviewJob.update.mockResolvedValue({});

    const result = await service.processReview(jobId);

    expect(result.reviewStatus).toBe('PARTIAL');

    const createCall = prisma.review.create.mock.calls[0][0];

    expect(createCall.data.status).toBe('PARTIAL');

    expect(createCall.data.validationResults.create).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          checkName: 'FINDING_REFERENCES',
          status: 'FAILED',
        }),
      ]),
    );
  });

  it('marks a review PARTIAL when a finding contains an invalid line range', async () => {
    prisma.reviewJob.updateMany.mockResolvedValue({ count: 1 });
    prisma.reviewJob.findUnique.mockResolvedValue({
      snapshot: validSnapshot,
    });

    aiReviewService.analyzeFiles.mockResolvedValue({
      summary: 'Review completed.',
      findings: [
        createFinding({
          startLine: 100,
          endLine: 101,
        }),
      ],
    });

    prisma.review.create.mockResolvedValue({
      id: 'review-4',
      status: 'PARTIAL',
      findings: [createFinding({ startLine: 100, endLine: 101 })],
      validationResults: [
        { checkName: 'SNAPSHOT_INTEGRITY', status: 'PASSED' },
        { checkName: 'FINDING_REFERENCES', status: 'FAILED' },
      ],
    });

    prisma.reviewJob.update.mockResolvedValue({});

    const result = await service.processReview(jobId);

    expect(result.reviewStatus).toBe('PARTIAL');

    const createCall = prisma.review.create.mock.calls[0][0];

    expect(createCall.data.validationResults.create).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          checkName: 'FINDING_REFERENCES',
          status: 'FAILED',
        }),
      ]),
    );
  });

  it('requeues failed jobs when retries remain', async () => {
    prisma.reviewJob.updateMany.mockResolvedValue({ count: 1 });

    prisma.reviewJob.findUnique
      .mockResolvedValueOnce({
        snapshot: validSnapshot,
      })
      .mockResolvedValueOnce({ attempts: 1 });

    aiReviewService.analyzeFiles.mockRejectedValue(
      new Error('AI provider unavailable'),
    );

    prisma.reviewJob.update.mockResolvedValue({});

    await expect(service.processReview(jobId)).resolves.toEqual({
      status: 'RETRY_QUEUED',
    });

    expect(prisma.reviewJob.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          status: 'QUEUED',
          errorCode: 'AI_REVIEW_FAILED',
        }),
      }),
    );
  });

  it('marks jobs as FAILED when retries are exhausted', async () => {
    prisma.reviewJob.updateMany.mockResolvedValue({ count: 1 });

    prisma.reviewJob.findUnique
      .mockResolvedValueOnce({
        snapshot: validSnapshot,
      })
      .mockResolvedValueOnce({ attempts: 3 });

    aiReviewService.analyzeFiles.mockRejectedValue(
      new Error('AI provider unavailable'),
    );

    prisma.reviewJob.update.mockResolvedValue({});

    await expect(service.processReview(jobId)).resolves.toEqual({
      status: 'FAILED',
    });

    expect(prisma.reviewJob.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          status: 'FAILED',
          errorCode: 'AI_REVIEW_FAILED',
        }),
      }),
    );
  });
});
