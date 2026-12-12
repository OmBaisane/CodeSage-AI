import { describe, expect, it, vi } from 'vitest';
import { AdminController } from './admin.controller.js';
import { AdminService } from './admin.service.js';

describe('AdminController', () => {
  const adminService = {
    findUsers: vi.fn(),
    findUser: vi.fn(),
    updateUserStatus: vi.fn(),
    findAuditLogs: vi.fn(),
    getOverview: vi.fn(),
    findReviewJobs: vi.fn(),
  };

  const controller = new AdminController(
    adminService as unknown as AdminService,
  );

  it('delegates user listing to AdminService', async () => {
    const query = { page: 1, limit: 20 };
    adminService.findUsers.mockResolvedValue({ data: [] });

    await expect(controller.findUsers(query)).resolves.toEqual({
      data: [],
    });

    expect(adminService.findUsers).toHaveBeenCalledWith(query);
  });

  it('delegates individual user lookup', async () => {
    adminService.findUser.mockResolvedValue({ id: 'user-1' });

    await expect(controller.findUser('user-1')).resolves.toEqual({
      id: 'user-1',
    });
  });

  it('passes the authenticated admin ID to status updates', async () => {
    const request = {
      user: { id: 'admin-1', role: 'ADMIN' },
    };
    const input = { status: 'SUSPENDED' as const };

    adminService.updateUserStatus.mockResolvedValue({
      status: 'SUSPENDED',
    });

    await controller.updateUserStatus(request as never, 'user-1', input);

    expect(adminService.updateUserStatus).toHaveBeenCalledWith(
      'admin-1',
      'user-1',
      input,
    );
  });

  it('delegates audit log retrieval', async () => {
    const query = { page: 1, limit: 20 };
    adminService.findAuditLogs.mockResolvedValue({ data: [] });

    await expect(controller.findAuditLogs(query)).resolves.toEqual({
      data: [],
    });

    expect(adminService.findAuditLogs).toHaveBeenCalledWith(query);
  });

  it('delegates overview retrieval to AdminService', async () => {
    const overview = {
      users: {
        total: 10,
        active: 8,
        suspended: 2,
      },
    };

    adminService.getOverview.mockResolvedValue(overview);

    await expect(controller.getOverview()).resolves.toEqual(overview);

    expect(adminService.getOverview).toHaveBeenCalledOnce();
  });

  it('delegates review job retrieval to AdminService', async () => {
    const query = {
      status: 'FAILED' as const,
      page: 1,
      limit: 20,
    };

    adminService.findReviewJobs.mockResolvedValue({
      data: [],
      pagination: {
        page: 1,
        limit: 20,
        total: 0,
        totalPages: 0,
      },
    });

    await controller.findReviewJobs(query);

    expect(adminService.findReviewJobs).toHaveBeenCalledWith(query);
  });
});
