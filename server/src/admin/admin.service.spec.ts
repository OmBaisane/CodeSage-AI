import { BadRequestException, NotFoundException } from '@nestjs/common';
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
  };

  const transaction = {
    user: {
      findUnique: vi.fn(),
      updateMany: vi.fn(),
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
      status: 'ACTIVE',
      role: 'USER',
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
});
