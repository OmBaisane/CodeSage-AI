import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { TextDecoder } from 'node:util';
import { PrismaService } from '../prisma/prisma.service.js';
import type {
  CreateProjectInput,
  PasteCodeInput,
  UpdateProjectInput,
} from './projects.schemas.js';
import {
  calculateContentHash,
  detectLanguage,
  MAX_FILE_SIZE,
  MAX_PROJECT_FILES,
  MAX_PROJECT_SIZE,
  normalizeFilePath,
  validateFileContent,
} from './project-files.utils.js';
import { extractProjectZip } from './project-zip.utils.js';
import { Prisma } from '../generated/prisma/client.js';

@Injectable()
export class ProjectsService {
  constructor(private readonly prisma: PrismaService) {}

  private async runQuotaTransaction<T>(
    operation: (transaction: Prisma.TransactionClient) => Promise<T>,
    timeoutMs = 5000,
  ): Promise<T> {
    const maxAttempts = 3;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        return await this.prisma.$transaction(operation, {
          isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
          timeout: timeoutMs,
        });
      } catch (error) {
        const isSerializationConflict =
          error instanceof Prisma.PrismaClientKnownRequestError &&
          error.code === 'P2034';

        if (!isSerializationConflict || attempt === maxAttempts) {
          throw error;
        }

        await new Promise((resolve) => setTimeout(resolve, attempt * 50));
      }
    }

    throw new Error('Transaction retry limit exceeded.');
  }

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

  async findFiles(userId: string, projectId: string) {
    await this.findOne(userId, projectId);

    return this.prisma.projectFile.findMany({
      where: { projectId },
      orderBy: { path: 'asc' },
      select: {
        id: true,
        projectId: true,
        path: true,
        language: true,
        sizeBytes: true,
        contentHash: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  }

  async findFile(userId: string, projectId: string, fileId: string) {
    await this.findOne(userId, projectId);

    const file = await this.prisma.projectFile.findFirst({
      where: {
        id: fileId,
        projectId,
      },
      select: {
        id: true,
        projectId: true,
        path: true,
        content: true,
        language: true,
        sizeBytes: true,
        contentHash: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!file) {
      throw new NotFoundException('Project file not found.');
    }

    return file;
  }

  async removeFile(userId: string, projectId: string, fileId: string) {
    await this.findOne(userId, projectId);

    const result = await this.prisma.projectFile.deleteMany({
      where: {
        id: fileId,
        projectId,
      },
    });

    if (result.count !== 1) {
      throw new NotFoundException('Project file not found.');
    }

    return { message: 'File deleted successfully.' };
  }

  async pasteCode(userId: string, projectId: string, input: PasteCodeInput) {
    const project = await this.prisma.project.findFirst({
      where: {
        id: projectId,
        userId,
      },
      select: { id: true },
    });

    if (!project) {
      throw new NotFoundException('Project not found.');
    }

    let filePath: string;
    let language: string;
    let sizeBytes: number;

    try {
      filePath = normalizeFilePath(input.path);
      language = detectLanguage(filePath);
      sizeBytes = validateFileContent(input.content);
    } catch (error) {
      throw new BadRequestException(
        error instanceof Error ? error.message : 'Invalid file.',
      );
    }

    const contentHash = calculateContentHash(input.content);

    return this.runQuotaTransaction(async (transaction) => {
      const existingFile = await transaction.projectFile.findUnique({
        where: {
          projectId_path: {
            projectId,
            path: filePath,
          },
        },
        select: { sizeBytes: true },
      });

      const [fileCount, totalSize] = await Promise.all([
        transaction.projectFile.count({ where: { projectId } }),
        transaction.projectFile.aggregate({
          where: { projectId },
          _sum: { sizeBytes: true },
        }),
      ]);

      if (!existingFile && fileCount >= MAX_PROJECT_FILES) {
        throw new BadRequestException(
          `A project can contain at most ${MAX_PROJECT_FILES} files.`,
        );
      }

      const updatedTotalSize =
        (totalSize._sum.sizeBytes ?? 0) -
        (existingFile?.sizeBytes ?? 0) +
        sizeBytes;

      if (updatedTotalSize > MAX_PROJECT_SIZE) {
        throw new BadRequestException(
          'Total project file size cannot exceed 10 MB.',
        );
      }

      return transaction.projectFile.upsert({
        where: {
          projectId_path: {
            projectId,
            path: filePath,
          },
        },
        create: {
          projectId,
          path: filePath,
          content: input.content,
          contentHash,
          language,
          sizeBytes,
        },
        update: {
          content: input.content,
          contentHash,
          language,
          sizeBytes,
        },
        select: {
          id: true,
          projectId: true,
          path: true,
          language: true,
          sizeBytes: true,
          contentHash: true,
          createdAt: true,
          updatedAt: true,
        },
      });
    });
  }

  async uploadFile(
    userId: string,
    projectId: string,
    file?: Express.Multer.File,
  ) {
    if (!file || !file.buffer) {
      throw new BadRequestException('A file must be uploaded.');
    }

    if (file.size > MAX_FILE_SIZE) {
      throw new BadRequestException('File size cannot exceed 1 MB.');
    }

    let content: string;

    try {
      content = new TextDecoder('utf-8', { fatal: true }).decode(file.buffer);
    } catch {
      throw new BadRequestException('File must contain valid UTF-8 text.');
    }

    return this.pasteCode(userId, projectId, {
      path: file.originalname,
      content,
    });
  }

  async uploadZip(userId: string, projectId: string, buffer: Buffer) {
    const project = await this.prisma.project.findFirst({
      where: {
        id: projectId,
        userId,
      },
      select: { id: true },
    });

    if (!project) {
      throw new NotFoundException('Project not found.');
    }

    const extractedFiles = await extractProjectZip(buffer);

    if (extractedFiles.length === 0) {
      throw new BadRequestException(
        'ZIP archive does not contain any supported files.',
      );
    }

    return this.runQuotaTransaction(async (transaction) => {
      const existingFiles = await transaction.projectFile.findMany({
        where: { projectId },
        select: {
          path: true,
          sizeBytes: true,
        },
      });

      const resultingFiles = new Map(
        existingFiles.map((file) => [file.path, file.sizeBytes]),
      );

      for (const file of extractedFiles) {
        resultingFiles.set(file.path, file.sizeBytes);
      }

      if (resultingFiles.size > MAX_PROJECT_FILES) {
        throw new BadRequestException(
          `A project can contain at most ${MAX_PROJECT_FILES} files.`,
        );
      }

      const resultingSize = Array.from(resultingFiles.values()).reduce(
        (total, size) => total + size,
        0,
      );

      if (resultingSize > MAX_PROJECT_SIZE) {
        throw new BadRequestException(
          'Total project file size cannot exceed 10 MB.',
        );
      }

      const savedFiles = [];

      for (const file of extractedFiles) {
        const savedFile = await transaction.projectFile.upsert({
          where: {
            projectId_path: {
              projectId,
              path: file.path,
            },
          },
          create: {
            projectId,
            path: file.path,
            content: file.content,
            contentHash: file.contentHash,
            language: file.language,
            sizeBytes: file.sizeBytes,
          },
          update: {
            content: file.content,
            contentHash: file.contentHash,
            language: file.language,
            sizeBytes: file.sizeBytes,
          },
          select: {
            id: true,
            projectId: true,
            path: true,
            language: true,
            sizeBytes: true,
            contentHash: true,
            createdAt: true,
            updatedAt: true,
          },
        });

        savedFiles.push(savedFile);
      }

      return {
        message: 'ZIP uploaded and extracted successfully.',
        fileCount: savedFiles.length,
        files: savedFiles,
      };
    }, 15000);
  }
}
