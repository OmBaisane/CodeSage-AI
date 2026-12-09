import { NotFoundException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PrismaService } from '../prisma/prisma.service.js';
import { ProjectsService } from './projects.service.js';

describe('ProjectsService', () => {
  let service: ProjectsService;

  const prisma = {
    project: {
      create: vi.fn(),
      findMany: vi.fn(),
      findFirst: vi.fn(),
      updateMany: vi.fn(),
      deleteMany: vi.fn(),
    },
  };

  const userId = 'user-1';
  const projectId = 'project-1';

  const project = {
    id: projectId,
    name: 'CodeSage AI',
    description: 'Code review platform',
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(() => {
    vi.clearAllMocks();

    service = new ProjectsService(prisma as unknown as PrismaService);
  });

  it('creates a project for the authenticated user', async () => {
    prisma.project.create.mockResolvedValue(project);

    await expect(
      service.create(userId, {
        name: 'CodeSage AI',
        description: 'Code review platform',
      }),
    ).resolves.toEqual(project);

    expect(prisma.project.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: {
          userId,
          name: 'CodeSage AI',
          description: 'Code review platform',
        },
      }),
    );
  });

  it('lists only the authenticated user projects', async () => {
    prisma.project.findMany.mockResolvedValue([project]);

    await expect(service.findAll(userId)).resolves.toEqual([project]);

    expect(prisma.project.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { userId },
      }),
    );
  });

  it('finds a project belonging to the authenticated user', async () => {
    prisma.project.findFirst.mockResolvedValue(project);

    await expect(service.findOne(userId, projectId)).resolves.toEqual(project);

    expect(prisma.project.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: projectId, userId },
      }),
    );
  });

  it('does not expose another user project', async () => {
    prisma.project.findFirst.mockResolvedValue(null);

    await expect(service.findOne(userId, projectId)).rejects.toThrow(
      NotFoundException,
    );
  });

  it('updates only a project belonging to the authenticated user', async () => {
    prisma.project.updateMany.mockResolvedValue({ count: 1 });
    prisma.project.findFirst.mockResolvedValue(project);

    await expect(
      service.update(userId, projectId, { name: 'Updated project' }),
    ).resolves.toEqual(project);

    expect(prisma.project.updateMany).toHaveBeenCalledWith({
      where: { id: projectId, userId },
      data: { name: 'Updated project' },
    });
  });

  it('rejects updating another user project', async () => {
    prisma.project.updateMany.mockResolvedValue({ count: 0 });

    await expect(
      service.update(userId, projectId, { name: 'Unauthorized update' }),
    ).rejects.toThrow(NotFoundException);
  });

  it('deletes only a project belonging to the authenticated user', async () => {
    prisma.project.deleteMany.mockResolvedValue({ count: 1 });

    await expect(service.remove(userId, projectId)).resolves.toEqual({
      message: 'Project deleted successfully.',
    });

    expect(prisma.project.deleteMany).toHaveBeenCalledWith({
      where: { id: projectId, userId },
    });
  });

  it('rejects deleting another user project', async () => {
    prisma.project.deleteMany.mockResolvedValue({ count: 0 });

    await expect(service.remove(userId, projectId)).rejects.toThrow(
      NotFoundException,
    );
  });
});
