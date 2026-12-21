import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PrismaService } from '../prisma/prisma.service.js';
import { AdminService } from './admin.service.js';

describe('AdminService', () => {
  let service: AdminService;

  const prisma = {
    user: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      count: vi.fn(),
    },
    auditLog: {
      findMany: vi.fn(),
      count: vi.fn(),
    },
    $transaction: vi.fn(),
    project: {
      count: vi.fn(),
    },
    review: {
      count: vi.fn(),
    },
    reviewJob: {
      groupBy: vi.fn(),
      findMany: vi.fn(),
      count: vi.fn(),
    },
  };

  const transaction = {
    user: {
      findUnique: vi.fn(),
      findUniqueOrThrow: vi.fn().mockResolvedValue({
        email: 'admin@example.com',
      }),
      updateMany: vi.fn(),
      count: vi.fn(),
    },
    session: {
      updateMany: vi.fn(),
    },
    auditLog: {
      create: vi.fn(),
    },
  };

  beforeEach(() => {
    vi.clearAllMocks();

    prisma.$transaction.mockImplementation(
      async (operations: unknown[] | ((tx: typeof transaction) => unknown)) => {
        if (typeof operations === 'function') {
          return operations(transaction);
        }

        return Promise.all(operations);
      },
    );

    service = new AdminService(prisma as unknown as PrismaService);
  });

  it('lists users without exposing password hashes', async () => {
    const users = [{ id: 'user-1', email: 'user@example.com' }];

    prisma.user.findMany.mockResolvedValue(users);
    prisma.user.count.mockResolvedValue(1);

    const result = await service.findUsers({
      page: 1,
      limit: 20,
    });

    expect(result.data).toEqual(users);
    expect(result.pagination.total).toBe(1);

    const query = prisma.user.findMany.mock.calls[0][0];

    expect(query.select).not.toHaveProperty('passwordHash');
    expect(query.select).not.toHaveProperty('sessions');
    expect(query.select).toHaveProperty('email', true);
  });

  it('finds an individual user', async () => {
    const user = { id: 'user-1', email: 'user@example.com' };

    prisma.user.findUnique.mockResolvedValue(user);

    await expect(service.findUser('user-1')).resolves.toEqual(user);
  });

  it('rejects when a user does not exist', async () => {
    prisma.user.findUnique.mockResolvedValue(null);

    await expect(service.findUser('missing')).rejects.toThrow(
      NotFoundException,
    );
  });

  it('suspends a user, revokes active sessions and creates an audit log', async () => {
    transaction.user.findUnique.mockResolvedValue({
      id: 'user-2',
      email: 'user2@example.com',
      role: 'USER',
      status: 'ACTIVE',
    });

    transaction.user.updateMany.mockResolvedValue({ count: 1 });
    transaction.session.updateMany.mockResolvedValue({ count: 2 });
    transaction.auditLog.create.mockResolvedValue({});

    const result = await service.updateUserStatus('admin-1', 'user-2', {
      status: 'SUSPENDED',
    });

    expect(result.status).toBe('SUSPENDED');

    expect(transaction.session.updateMany).toHaveBeenCalledWith({
      where: {
        userId: 'user-2',
        revokedAt: null,
      },
      data: {
        revokedAt: expect.any(Date),
      },
    });

    expect(transaction.auditLog.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          actorId: 'admin-1',
          targetUserId: 'user-2',
          action: 'USER_SUSPENDED',
        }),
      }),
    );
  });

  it('does not revoke sessions when activating a suspended user', async () => {
    transaction.user.findUnique.mockResolvedValue({
      id: 'user-2',
      status: 'SUSPENDED',
      role: 'USER',
    });

    transaction.user.updateMany.mockResolvedValue({ count: 1 });
    transaction.auditLog.create.mockResolvedValue({});

    const result = await service.updateUserStatus('admin-1', 'user-2', {
      status: 'ACTIVE',
    });

    expect(result.status).toBe('ACTIVE');
    expect(transaction.session.updateMany).not.toHaveBeenCalled();
  });

  it('prevents an admin from changing their own status', async () => {
    transaction.user.findUnique.mockResolvedValue({
      id: 'admin-1',
      status: 'ACTIVE',
      role: 'ADMIN',
    });

    await expect(
      service.updateUserStatus('admin-1', 'admin-1', {
        status: 'SUSPENDED',
      }),
    ).rejects.toThrow(BadRequestException);

    expect(transaction.user.updateMany).not.toHaveBeenCalled();
  });

  it('prevents changing another admin account status', async () => {
    transaction.user.findUnique.mockResolvedValue({
      id: 'admin-2',
      status: 'ACTIVE',
      role: 'ADMIN',
    });

    await expect(
      service.updateUserStatus('admin-1', 'admin-2', {
        status: 'SUSPENDED',
      }),
    ).rejects.toThrow(BadRequestException);

    expect(transaction.user.updateMany).not.toHaveBeenCalled();
  });

  it('retrieves audit logs with pagination', async () => {
    const logs = [{ id: 'log-1', action: 'USER_SUSPENDED' }];

    prisma.auditLog.findMany.mockResolvedValue(logs);
    prisma.auditLog.count.mockResolvedValue(1);

    const result = await service.findAuditLogs({
      page: 1,
      limit: 20,
    });

    expect(result.data).toEqual(logs);
    expect(result.pagination.total).toBe(1);
  });

  it('returns admin overview statistics', async () => {
    prisma.user.count
      .mockResolvedValueOnce(10)
      .mockResolvedValueOnce(8)
      .mockResolvedValueOnce(2);

    prisma.project.count.mockResolvedValue(15);
    prisma.review.count.mockResolvedValue(12);

    prisma.reviewJob.groupBy.mockResolvedValue([
      { status: 'QUEUED', _count: { _all: 2 } },
      { status: 'COMPLETED', _count: { _all: 8 } },
      { status: 'FAILED', _count: { _all: 1 } },
    ]);

    await expect(service.getOverview()).resolves.toEqual({
      users: {
        total: 10,
        active: 8,
        suspended: 2,
      },
      projects: {
        total: 15,
      },
      reviews: {
        total: 12,
      },
      reviewJobs: {
        QUEUED: 2,
        PROCESSING: 0,
        COMPLETED: 8,
        FAILED: 1,
        CANCELLED: 0,
      },
    });
  });

  it('retrieves review jobs with pagination and project information', async () => {
    const jobs = [
      {
        id: 'job-1',
        status: 'FAILED',
        attempts: 3,
        snapshot: {
          project: {
            id: 'project-1',
            name: 'Test Project',
            user: {
              id: 'user-1',
              email: 'user@example.com',
            },
          },
        },
      },
    ];

    prisma.reviewJob.findMany.mockResolvedValue(jobs);
    prisma.reviewJob.count.mockResolvedValue(1);

    const result = await service.findReviewJobs({
      status: 'FAILED',
      page: 1,
      limit: 20,
    });

    expect(result.data).toEqual(jobs);
    expect(result.pagination.total).toBe(1);

    const query = prisma.reviewJob.findMany.mock.calls[0][0];

    expect(query.where).toEqual({ status: 'FAILED' });
    expect(query.select.snapshot.select.project.select.user.select).toEqual({
      id: true,
      email: true,
    });
  });

  it('promotes a USER to ADMIN and creates an audit log', async () => {
    transaction.user.findUnique.mockResolvedValue({
      id: 'user-2',
      email: 'user2@example.com',
      role: 'USER',
      status: 'ACTIVE',
    });

    transaction.user.updateMany.mockResolvedValue({ count: 1 });
    transaction.auditLog.create.mockResolvedValue({});

    const result = await service.updateUserRole('admin-1', 'user-2', {
      role: 'ADMIN',
    });

    expect(result.role).toBe('ADMIN');

    expect(transaction.user.updateMany).toHaveBeenCalledWith({
      where: {
        id: 'user-2',
        role: 'USER',
        status: 'ACTIVE',
      },
      data: {
        role: 'ADMIN',
      },
    });

    expect(transaction.auditLog.create).toHaveBeenCalledWith({
      data: {
        actorId: 'admin-1',
        actorEmail: 'admin@example.com',
        targetUserId: 'user-2',
        targetUserEmail: 'user2@example.com',
        action: 'USER_ROLE_CHANGED',
        metadata: {
          previousRole: 'USER',
          newRole: 'ADMIN',
        },
      },
    });
  });

  it('demotes an ADMIN when another active ADMIN exists', async () => {
    transaction.user.findUnique.mockResolvedValue({
      id: 'admin-2',
      role: 'ADMIN',
      status: 'ACTIVE',
    });

    transaction.user.count.mockResolvedValue(2);
    transaction.user.updateMany.mockResolvedValue({ count: 1 });
    transaction.auditLog.create.mockResolvedValue({});

    const result = await service.updateUserRole('admin-1', 'admin-2', {
      role: 'USER',
    });

    expect(result.role).toBe('USER');

    expect(transaction.user.count).toHaveBeenCalledWith({
      where: {
        role: 'ADMIN',
        status: 'ACTIVE',
      },
    });

    expect(transaction.user.updateMany).toHaveBeenCalled();
    expect(transaction.auditLog.create).toHaveBeenCalled();
  });

  it('prevents demoting the last active ADMIN', async () => {
    transaction.user.findUnique.mockResolvedValue({
      id: 'admin-2',
      role: 'ADMIN',
      status: 'ACTIVE',
    });

    transaction.user.count.mockResolvedValue(1);

    await expect(
      service.updateUserRole('admin-1', 'admin-2', {
        role: 'USER',
      }),
    ).rejects.toThrow(BadRequestException);

    expect(transaction.user.updateMany).not.toHaveBeenCalled();
    expect(transaction.auditLog.create).not.toHaveBeenCalled();
  });

  it('prevents an ADMIN from changing their own role', async () => {
    transaction.user.findUnique.mockResolvedValue({
      id: 'admin-1',
      role: 'ADMIN',
      status: 'ACTIVE',
    });

    await expect(
      service.updateUserRole('admin-1', 'admin-1', {
        role: 'USER',
      }),
    ).rejects.toThrow(BadRequestException);

    expect(transaction.user.updateMany).not.toHaveBeenCalled();
  });

  it('rejects role changes for a non-existent user', async () => {
    transaction.user.findUnique.mockResolvedValue(null);

    await expect(
      service.updateUserRole('admin-1', 'missing-user', {
        role: 'ADMIN',
      }),
    ).rejects.toThrow(NotFoundException);

    expect(transaction.user.updateMany).not.toHaveBeenCalled();
  });

  it('does not update or audit when the user already has the requested role', async () => {
    transaction.user.findUnique.mockResolvedValue({
      id: 'user-2',
      email: 'user2@example.com',
      role: 'USER',
      status: 'ACTIVE',
    });

    const result = await service.updateUserRole('admin-1', 'user-2', {
      role: 'USER',
    });

    expect(result.role).toBe('USER');
    expect(transaction.user.updateMany).not.toHaveBeenCalled();
    expect(transaction.auditLog.create).not.toHaveBeenCalled();
  });

  it('rejects a concurrent role update', async () => {
    transaction.user.findUnique.mockResolvedValue({
      id: 'user-2',
      email: 'user2@example.com',
      role: 'USER',
      status: 'ACTIVE',
    });

    transaction.user.updateMany.mockResolvedValue({ count: 0 });

    await expect(
      service.updateUserRole('admin-1', 'user-2', {
        role: 'ADMIN',
      }),
    ).rejects.toThrow(ConflictException);

    expect(transaction.auditLog.create).not.toHaveBeenCalled();
  });

  it('converts Prisma serialization conflicts into ConflictException', async () => {
    prisma.$transaction.mockRejectedValueOnce({
      code: 'P2034',
    });

    await expect(
      service.updateUserRole('admin-1', 'user-2', {
        role: 'ADMIN',
      }),
    ).rejects.toThrow(ConflictException);
  });
});
