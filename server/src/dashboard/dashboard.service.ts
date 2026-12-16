import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class DashboardService {
  constructor(private readonly prisma: PrismaService) {}

  async getOverview(userId: string) {
    const projectFilter = { userId };

    const reviewFilter = {
      job: {
        snapshot: {
          project: { userId },
        },
      },
    };

    const jobFilter = {
      snapshot: {
        project: { userId },
      },
    };

    const [
      totalProjects,
      totalFiles,
      totalSnapshots,
      totalReviews,
      reviewStatuses,
      jobStatuses,
      severityGroups,
      recentJobs,
      projects,
    ] = await Promise.all([
      this.prisma.project.count({
        where: projectFilter,
      }),

      this.prisma.projectFile.count({
        where: {
          project: projectFilter,
        },
      }),

      this.prisma.reviewSnapshot.count({
        where: {
          project: projectFilter,
        },
      }),

      this.prisma.review.count({
        where: reviewFilter,
      }),

      this.prisma.review.groupBy({
        by: ['status'],
        where: reviewFilter,
        _count: { _all: true },
      }),

      this.prisma.reviewJob.groupBy({
        by: ['status'],
        where: jobFilter,
        _count: { _all: true },
      }),

      this.prisma.finding.groupBy({
        by: ['severity'],
        where: {
          review: reviewFilter,
        },
        _count: { _all: true },
      }),

      this.prisma.reviewJob.findMany({
        where: jobFilter,
        orderBy: { createdAt: 'desc' },
        take: 8,
        select: {
          id: true,
          status: true,
          errorCode: true,
          createdAt: true,
          finishedAt: true,
          snapshot: {
            select: {
              project: {
                select: {
                  id: true,
                  name: true,
                },
              },
            },
          },
          review: {
            select: {
              id: true,
              status: true,
              summary: true,
              _count: {
                select: {
                  findings: true,
                },
              },
            },
          },
        },
      }),

      this.prisma.project.findMany({
        where: projectFilter,
        orderBy: { updatedAt: 'desc' },
        take: 6,
        select: {
          id: true,
          name: true,
          updatedAt: true,
          _count: {
            select: {
              files: true,
            },
          },
          snapshots: {
            orderBy: { createdAt: 'desc' },
            take: 1,
            select: {
              job: {
                select: {
                  status: true,
                  review: {
                    select: {
                      status: true,
                      _count: {
                        select: {
                          findings: true,
                        },
                      },
                      findings: {
                        where: {
                          severity: {
                            in: ['CRITICAL', 'HIGH'],
                          },
                        },
                        select: {
                          severity: true,
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      }),
    ]);

    const countStatuses = (
      groups: { status: string; _count: { _all: number } }[],
      status: string,
    ) => groups.find((item) => item.status === status)?._count._all ?? 0;

    const severityBreakdown = Object.fromEntries(
      ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW', 'INFO'].map((severity) => [
        severity,
        severityGroups.find((item) => item.severity === severity)?._count
          ._all ?? 0,
      ]),
    );

    const projectHealth = projects.map((project) => {
      const latestJob = project.snapshots[0]?.job;
      const review = latestJob?.review;

      let health:
        'NOT_REVIEWED' | 'REVIEW_FAILED' | 'HEALTHY' | 'NEEDS_ATTENTION';

      if (!latestJob) {
        health = 'NOT_REVIEWED';
      } else if (latestJob.status === 'FAILED') {
        health = 'REVIEW_FAILED';
      } else if (latestJob.status !== 'COMPLETED' || !review) {
        health = 'NOT_REVIEWED';
      } else if (
        review.findings.some(
          (finding) =>
            finding.severity === 'CRITICAL' || finding.severity === 'HIGH',
        )
      ) {
        health = 'NEEDS_ATTENTION';
      } else {
        health = 'HEALTHY';
      }

      return {
        id: project.id,
        name: project.name,
        fileCount: project._count.files,
        updatedAt: project.updatedAt,
        latestReviewStatus: review?.status ?? null,
        findingCount: review?._count.findings ?? 0,
        health,
      };
    });

    return {
      stats: {
        totalProjects,
        totalFiles,
        totalSnapshots,
        totalReviews,
        successfulReviews: countStatuses(reviewStatuses, 'COMPLETED'),
        partialReviews: countStatuses(reviewStatuses, 'PARTIAL'),
        failedReviews: countStatuses(jobStatuses, 'FAILED'),
        queuedReviews: countStatuses(jobStatuses, 'QUEUED'),
        processingReviews: countStatuses(jobStatuses, 'PROCESSING'),
      },
      severityBreakdown,
      recentActivity: recentJobs.map((job) => ({
        id: job.id,
        status: job.status,
        errorCode: job.errorCode,
        createdAt: job.createdAt,
        finishedAt: job.finishedAt,
        project: job.snapshot.project,
        review: job.review
          ? {
              id: job.review.id,
              status: job.review.status,
              summary: job.review.summary,
              findingCount: job.review._count.findings,
            }
          : null,
      })),
      projectHealth,
    };
  }
}
