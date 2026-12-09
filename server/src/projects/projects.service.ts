import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import type {
  CreateProjectInput,
  UpdateProjectInput,
} from './projects.schemas.js';

@Injectable()
export class ProjectsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: string, input: CreateProjectInput) {
    return this.prisma.project.create({
      data: {
        userId,
        name: input.name,
        description: input.description,
      },
      select: {
        id: true,
        name: true,
        description: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  }

  async findAll(userId: string) {
    return this.prisma.project.findMany({
      where: { userId },
      orderBy: { updatedAt: 'desc' },
      select: {
        id: true,
        name: true,
        description: true,
        createdAt: true,
        updatedAt: true,
        _count: {
          select: {
            files: true,
            snapshots: true,
          },
        },
      },
    });
  }

  async findOne(userId: string, projectId: string) {
    const project = await this.prisma.project.findFirst({
      where: {
        id: projectId,
        userId,
      },
      select: {
        id: true,
        name: true,
        description: true,
        createdAt: true,
        updatedAt: true,
        _count: {
          select: {
            files: true,
            snapshots: true,
          },
        },
      },
    });

    if (!project) {
      throw new NotFoundException('Project not found.');
    }

    return project;
  }

  async update(userId: string, projectId: string, input: UpdateProjectInput) {
    const result = await this.prisma.project.updateMany({
      where: {
        id: projectId,
        userId,
      },
      data: input,
    });

    if (result.count !== 1) {
      throw new NotFoundException('Project not found.');
    }

    return this.findOne(userId, projectId);
  }

  async remove(userId: string, projectId: string) {
    const result = await this.prisma.project.deleteMany({
      where: {
        id: projectId,
        userId,
      },
    });

    if (result.count !== 1) {
      throw new NotFoundException('Project not found.');
    }

    return { message: 'Project deleted successfully.' };
  }
}
