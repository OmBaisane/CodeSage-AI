import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import type {
  AdminAuditLogsQuery,
  AdminUsersQuery,
  UpdateUserStatusInput,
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
          status: true,
          role: true,
        },
      });

      if (!user) {
        throw new NotFoundException('User not found.');
      }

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
}
