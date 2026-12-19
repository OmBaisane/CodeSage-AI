import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import type {
  AdminAuditLogsQuery,
  AdminReviewJobsQuery,
  AdminUsersQuery,
  UpdateUserStatusInput,
  UpdateUserRoleInput,
} from './admin.schemas.js';

@Injectable()
export class AdminService {
  constructor(private readonly prisma: PrismaService) {}

  async findUsers(query: AdminUsersQuery) {
    const { search, page, limit } = query;

    const where = search
      ? {
          email: {
            contains: search,
            mode: 'insensitive' as const,
          },
        }
      : {};

    const [users, total] = await this.prisma.$transaction([
      this.prisma.user.findMany({
        where,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        skip: (page - 1) * limit,
        take: limit,
        select: {
          id: true,
          email: true,
          name: true,
          status: true,
          role: true,
          createdAt: true,
          updatedAt: true,
          _count: {
            select: {
              projects: true,
            },
          },
        },
      }),
      this.prisma.user.count({ where }),
    ]);

    return {
      data: users,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findUser(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        status: true,
        role: true,
        createdAt: true,
        updatedAt: true,
        _count: {
          select: {
            projects: true,
            sessions: true,
          },
        },
      },
    });

    if (!user) {
      throw new NotFoundException('User not found.');
    }

    return user;
  }

  async updateUserStatus(
    actorId: string,
    targetUserId: string,
    input: UpdateUserStatusInput,
  ) {
    return this.prisma.$transaction(async (transaction) => {
      const user = await transaction.user.findUnique({
        where: { id: targetUserId },
        select: {
          id: true,
          email: true,
          status: true,
          role: true,
        },
      });

      if (!user) {
        throw new NotFoundException('User not found.');
      }

      const actor = await transaction.user.findUniqueOrThrow({
        where: { id: actorId },
        select: { email: true },
      });

      if (actorId === targetUserId) {
        throw new BadRequestException(
          'You cannot change your own account status.',
        );
      }

      if (user.role === 'ADMIN') {
        throw new BadRequestException(
          'Admin account status cannot be changed through this endpoint.',
        );
      }

      if (user.status === input.status) {
        return {
          message: 'User already has the requested status.',
          status: user.status,
        };
      }

      const result = await transaction.user.updateMany({
        where: {
          id: targetUserId,
          role: 'USER',
          status: user.status,
        },
        data: {
          status: input.status,
        },
      });

      if (result.count !== 1) {
        throw new ConflictException(
          'User status changed concurrently. Please retry.',
        );
      }

      if (input.status === 'SUSPENDED') {
        await transaction.session.updateMany({
          where: {
            userId: targetUserId,
            revokedAt: null,
          },
          data: {
            revokedAt: new Date(),
          },
        });
      }

      await transaction.auditLog.create({
        data: {
          actorId,
          targetUserId,
          actorEmail: actor.email,
          targetUserEmail: user.email,
          action:
            input.status === 'SUSPENDED' ? 'USER_SUSPENDED' : 'USER_ACTIVATED',
          metadata: {
            previousStatus: user.status,
            newStatus: input.status,
          },
        },
      });

      return {
        message: 'User status updated successfully.',
        status: input.status,
      };
    });
  }

  async updateUserRole(
    actorId: string,
    targetUserId: string,
    input: UpdateUserRoleInput,
  ) {
    try {
      return await this.prisma.$transaction(
        async (transaction) => {
          const user = await transaction.user.findUnique({
            where: { id: targetUserId },
            select: {
              id: true,
              email: true,
              role: true,
              status: true,
            },
          });

          if (!user) {
            throw new NotFoundException('User not found.');
          }

          const actor = await transaction.user.findUniqueOrThrow({
            where: { id: actorId },
            select: { email: true },
          });

          if (actorId === targetUserId) {
            throw new BadRequestException(
              'You cannot change your own account role.',
            );
          }

          if (user.role === input.role) {
            return {
              message: 'User already has the requested role.',
              role: user.role,
            };
          }

          if (
            user.role === 'ADMIN' &&
            input.role === 'USER' &&
            user.status === 'ACTIVE'
          ) {
            const activeAdminCount = await transaction.user.count({
              where: {
                role: 'ADMIN',
                status: 'ACTIVE',
              },
            });

            if (activeAdminCount <= 1) {
              throw new BadRequestException(
                'Cannot demote the last active administrator.',
              );
            }
          }

          const result = await transaction.user.updateMany({
            where: {
              id: targetUserId,
              role: user.role,
              status: user.status,
            },
            data: {
              role: input.role,
            },
          });

          if (result.count !== 1) {
            throw new ConflictException(
              'User role changed concurrently. Please retry.',
            );
          }

          await transaction.auditLog.create({
            data: {
              actorId,
              targetUserId,
              actorEmail: actor.email,
              targetUserEmail: user.email,
              action: 'USER_ROLE_CHANGED',
              metadata: {
                previousRole: user.role,
                newRole: input.role,
              },
            },
          });

          return {
            message: 'User role updated successfully.',
            role: input.role,
          };
        },
        {
          isolationLevel: 'Serializable',
        },
      );
    } catch (error) {
      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        error.code === 'P2034'
      ) {
        throw new ConflictException(
          'Concurrent role update detected. Please retry.',
        );
      }

      throw error;
    }
  }

  async findAuditLogs(query: AdminAuditLogsQuery) {
    const { action, page, limit } = query;

    const where = action ? { action } : {};

    const [logs, total] = await this.prisma.$transaction([
      this.prisma.auditLog.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
        select: {
          id: true,
          action: true,
          metadata: true,
          actorEmail: true,
          targetUserEmail: true,
          createdAt: true,
          actor: {
            select: {
              id: true,
              email: true,
            },
          },
          targetUser: {
            select: {
              id: true,
              email: true,
            },
          },
        },
      }),
      this.prisma.auditLog.count({ where }),
    ]);

    return {
      data: logs,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async getOverview() {
    const [
      totalUsers,
      activeUsers,
      suspendedUsers,
      totalProjects,
      totalReviews,
      reviewJobGroups,
    ] = await Promise.all([
      this.prisma.user.count(),
      this.prisma.user.count({
        where: { status: 'ACTIVE' },
      }),
      this.prisma.user.count({
        where: { status: 'SUSPENDED' },
      }),
      this.prisma.project.count(),
      this.prisma.review.count(),
      this.prisma.reviewJob.groupBy({
        by: ['status'],
        _count: {
          _all: true,
        },
      }),
    ]);

    const reviewJobs = {
      QUEUED: 0,
      PROCESSING: 0,
      COMPLETED: 0,
      FAILED: 0,
      CANCELLED: 0,
    };

    for (const group of reviewJobGroups) {
      reviewJobs[group.status] = group._count._all;
    }

    return {
      users: {
        total: totalUsers,
        active: activeUsers,
        suspended: suspendedUsers,
      },
      projects: {
        total: totalProjects,
      },
      reviews: {
        total: totalReviews,
      },
      reviewJobs,
    };
  }

  async findReviewJobs(query: AdminReviewJobsQuery) {
    const { status, page, limit } = query;

    const where = status ? { status } : {};

    const [jobs, total] = await this.prisma.$transaction([
      this.prisma.reviewJob.findMany({
        where,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        skip: (page - 1) * limit,
        take: limit,
        select: {
          id: true,
          status: true,
          attempts: true,
          errorCode: true,
          startedAt: true,
          finishedAt: true,
          createdAt: true,
          updatedAt: true,
          review: {
            select: {
              id: true,
              status: true,
              completedAt: true,
            },
          },
          snapshot: {
            select: {
              id: true,
              fileCount: true,
              totalBytes: true,
              project: {
                select: {
                  id: true,
                  name: true,
                  user: {
                    select: {
                      id: true,
                      email: true,
                    },
                  },
                },
              },
            },
          },
        },
      }),
      this.prisma.reviewJob.count({ where }),
    ]);

    return {
      data: jobs,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }
}
