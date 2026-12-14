import yazl from 'yazl';
import { NotFoundException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { ProjectsService } from './projects.service.js';

async function createZip(files: Record<string, string>): Promise<Buffer> {
  const zip = new yazl.ZipFile();
  const chunks: Buffer[] = [];

  const result = new Promise<Buffer>((resolve, reject) => {
    zip.outputStream.on('data', (chunk: Buffer) => {
      chunks.push(chunk);
    });

    zip.outputStream.on('error', reject);

    zip.outputStream.on('end', () => {
      resolve(Buffer.concat(chunks));
    });
  });

  for (const [filePath, content] of Object.entries(files)) {
    zip.addBuffer(Buffer.from(content, 'utf8'), filePath, {
      compress: false,
    });
  }

  zip.end();

  return result;
}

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
    projectFile: {
      findMany: vi.fn(),
      findFirst: vi.fn(),
      findUnique: vi.fn(),
      count: vi.fn(),
      aggregate: vi.fn(),
      upsert: vi.fn(),
      deleteMany: vi.fn(),
    },
    $transaction: vi.fn(),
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

    prisma.$transaction.mockImplementation(
      async (callback: (transaction: typeof prisma) => Promise<unknown>) =>
        callback(prisma),
    );

    prisma.projectFile.findUnique.mockResolvedValue(null);
    prisma.projectFile.count.mockResolvedValue(0);

    prisma.projectFile.aggregate.mockResolvedValue({
      _sum: { sizeBytes: 0 },
    });

    prisma.projectFile.upsert.mockResolvedValue({
      id: 'file-1',
      projectId,
      path: 'src/index.ts',
      language: 'typescript',
      sizeBytes: 20,
      contentHash: 'hash-1',
      createdAt: new Date(),
      updatedAt: new Date(),
    });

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

  it('creates a new file using pasteCode', async () => {
    prisma.project.findFirst.mockResolvedValue({ id: projectId });

    const result = await service.pasteCode(userId, projectId, {
      path: 'src/index.ts',
      content: 'console.log("Hello CodeSage");',
    });

    expect(result).toEqual(
      expect.objectContaining({
        id: 'file-1',
        projectId,
        path: 'src/index.ts',
      }),
    );

    expect(prisma.$transaction).toHaveBeenCalledOnce();
    expect(prisma.projectFile.upsert).toHaveBeenCalledOnce();
  });

  it('rejects pasteCode when project does not belong to user', async () => {
    prisma.project.findFirst.mockResolvedValue(null);

    await expect(
      service.pasteCode(userId, projectId, {
        path: 'src/index.ts',
        content: 'console.log("Hello");',
      }),
    ).rejects.toThrow(NotFoundException);

    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('rejects pasteCode when project file count limit is reached', async () => {
    prisma.project.findFirst.mockResolvedValue({ id: projectId });
    prisma.projectFile.count.mockResolvedValue(100);

    await expect(
      service.pasteCode(userId, projectId, {
        path: 'src/new.ts',
        content: 'console.log("Hello");',
      }),
    ).rejects.toThrow('A project can contain at most 100 files.');

    expect(prisma.projectFile.upsert).not.toHaveBeenCalled();
  });

  it('rejects pasteCode when total project size exceeds the limit', async () => {
    prisma.project.findFirst.mockResolvedValue({ id: projectId });

    prisma.projectFile.aggregate.mockResolvedValue({
      _sum: { sizeBytes: 10 * 1024 * 1024 },
    });

    await expect(
      service.pasteCode(userId, projectId, {
        path: 'src/new.ts',
        content: 'console.log("Hello");',
      }),
    ).rejects.toThrow('Total project file size cannot exceed 10 MB.');

    expect(prisma.projectFile.upsert).not.toHaveBeenCalled();
  });

  it('updates an existing file without increasing file count', async () => {
    prisma.project.findFirst.mockResolvedValue({ id: projectId });

    prisma.projectFile.findUnique.mockResolvedValue({
      sizeBytes: 10,
    });

    prisma.projectFile.count.mockResolvedValue(100);

    await expect(
      service.pasteCode(userId, projectId, {
        path: 'src/index.ts',
        content: 'console.log("Updated");',
      }),
    ).resolves.toEqual(
      expect.objectContaining({
        path: 'src/index.ts',
      }),
    );

    expect(prisma.projectFile.upsert).toHaveBeenCalledOnce();
  });

  it('rejects pasteCode when file path is invalid', async () => {
    prisma.project.findFirst.mockResolvedValue({ id: projectId });

    await expect(
      service.pasteCode(userId, projectId, {
        path: '../outside.ts',
        content: 'console.log("Hello");',
      }),
    ).rejects.toThrow();

    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('rejects uploadFile when no file is provided', async () => {
    await expect(
      service.uploadFile(userId, projectId, undefined),
    ).rejects.toThrow('A file must be uploaded.');
  });

  it('rejects uploadFile when file exceeds the size limit', async () => {
    await expect(
      service.uploadFile(userId, projectId, {
        originalname: 'large.ts',
        buffer: Buffer.alloc(0),
        size: 1024 * 1024 + 1,
      } as Express.Multer.File),
    ).rejects.toThrow('File size cannot exceed 1 MB.');
  });

  it('rejects uploadFile containing invalid UTF-8', async () => {
    await expect(
      service.uploadFile(userId, projectId, {
        originalname: 'invalid.ts',
        buffer: Buffer.from([0xff, 0xfe]),
        size: 2,
      } as Express.Multer.File),
    ).rejects.toThrow('File must contain valid UTF-8 text.');
  });

  it('uploads a valid UTF-8 file through pasteCode', async () => {
    prisma.project.findFirst.mockResolvedValue({ id: projectId });

    const content = 'console.log("Uploaded successfully");';

    await service.uploadFile(userId, projectId, {
      originalname: 'src/index.ts',
      buffer: Buffer.from(content, 'utf8'),
      size: Buffer.byteLength(content, 'utf8'),
    } as Express.Multer.File);

    expect(prisma.projectFile.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          projectId_path: {
            projectId,
            path: 'src/index.ts',
          },
        },
        create: expect.objectContaining({
          content,
          path: 'src/index.ts',
        }),
      }),
    );
  });
  it('uploads valid ZIP files into the project', async () => {
    prisma.project.findFirst.mockResolvedValue({ id: projectId });
    prisma.projectFile.findMany.mockResolvedValue([]);

    const zip = await createZip({
      'src/index.ts': 'console.log("Hello");',
      'src/utils.ts': 'export const sum = (a: number, b: number) => a + b;',
    });

    const result = await service.uploadZip(userId, projectId, zip);

    expect(prisma.projectFile.upsert).toHaveBeenCalledTimes(2);

    expect(prisma.projectFile.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          projectId_path: {
            projectId,
            path: 'src/index.ts',
          },
        },
        create: expect.objectContaining({
          content: 'console.log("Hello");',
          language: 'typescript',
        }),
      }),
    );

    expect(result).toEqual(
      expect.objectContaining({
        message: 'ZIP uploaded and extracted successfully.',
        fileCount: 2,
        files: expect.any(Array),
      }),
    );

    expect(result.files).toHaveLength(2);
  });

  it('rejects ZIP upload when project does not belong to user', async () => {
    prisma.project.findFirst.mockResolvedValue(null);

    const zip = await createZip({
      'src/index.ts': 'console.log("Hello");',
    });

    await expect(service.uploadZip(userId, projectId, zip)).rejects.toThrow(
      NotFoundException,
    );

    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('rejects an empty ZIP archive', async () => {
    prisma.project.findFirst.mockResolvedValue({ id: projectId });

    const zip = await createZip({});

    await expect(service.uploadZip(userId, projectId, zip)).rejects.toThrow(
      'ZIP archive does not contain any supported files.',
    );

    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('rejects a corrupted ZIP archive', async () => {
    prisma.project.findFirst.mockResolvedValue({ id: projectId });

    await expect(
      service.uploadZip(
        userId,
        projectId,
        Buffer.from('not a valid ZIP archive'),
      ),
    ).rejects.toThrow('Invalid or corrupted ZIP archive.');
  });

  it('rejects ZIP upload when resulting file count exceeds the limit', async () => {
    prisma.project.findFirst.mockResolvedValue({ id: projectId });

    prisma.projectFile.findMany.mockResolvedValue(
      Array.from({ length: 100 }, (_, index) => ({
        path: `src/file-${index}.ts`,
        sizeBytes: 10,
      })),
    );

    const zip = await createZip({
      'src/new.ts': 'console.log("New file");',
    });

    await expect(service.uploadZip(userId, projectId, zip)).rejects.toThrow(
      'A project can contain at most 100 files.',
    );

    expect(prisma.projectFile.upsert).not.toHaveBeenCalled();
  });

  it('rejects ZIP upload when resulting project size exceeds the limit', async () => {
    prisma.project.findFirst.mockResolvedValue({ id: projectId });

    prisma.projectFile.findMany.mockResolvedValue([
      {
        path: 'src/existing.ts',
        sizeBytes: 10_000_000,
      },
    ]);

    const zip = await createZip({
      'src/new.ts': 'a',
    });

    await expect(service.uploadZip(userId, projectId, zip)).rejects.toThrow(
      'Total project file size cannot exceed 10 MB.',
    );

    expect(prisma.projectFile.upsert).not.toHaveBeenCalled();
  });

  it('replaces existing files during ZIP upload without increasing file count', async () => {
    prisma.project.findFirst.mockResolvedValue({ id: projectId });

    prisma.projectFile.findMany.mockResolvedValue([
      {
        path: 'src/index.ts',
        sizeBytes: 10,
      },
    ]);

    const content = 'console.log("Updated through ZIP");';

    const zip = await createZip({
      'src/index.ts': content,
    });

    await service.uploadZip(userId, projectId, zip);

    expect(prisma.projectFile.upsert).toHaveBeenCalledOnce();

    expect(prisma.projectFile.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          projectId_path: {
            projectId,
            path: 'src/index.ts',
          },
        },
        update: expect.objectContaining({
          content,
        }),
      }),
    );
  });

  it('retries a quota transaction after one serialization conflict', async () => {
    prisma.project.findFirst.mockResolvedValue({ id: projectId });

    const conflict = new Prisma.PrismaClientKnownRequestError(
      'Transaction serialization conflict',
      {
        code: 'P2034',
        clientVersion: 'test',
      },
    );

    prisma.$transaction.mockRejectedValueOnce(conflict);

    await service.pasteCode(userId, projectId, {
      path: 'src/retry.ts',
      content: 'console.log("Retry");',
    });

    expect(prisma.$transaction).toHaveBeenCalledTimes(2);
    expect(prisma.projectFile.upsert).toHaveBeenCalledOnce();
  });

  it('succeeds after two serialization conflicts', async () => {
    prisma.project.findFirst.mockResolvedValue({ id: projectId });

    const conflict = new Prisma.PrismaClientKnownRequestError(
      'Transaction serialization conflict',
      {
        code: 'P2034',
        clientVersion: 'test',
      },
    );

    prisma.$transaction
      .mockRejectedValueOnce(conflict)
      .mockRejectedValueOnce(conflict);

    await service.pasteCode(userId, projectId, {
      path: 'src/retry.ts',
      content: 'console.log("Third attempt");',
    });

    expect(prisma.$transaction).toHaveBeenCalledTimes(3);
    expect(prisma.projectFile.upsert).toHaveBeenCalledOnce();
  });

  it('throws after exhausting all serialization retry attempts', async () => {
    prisma.project.findFirst.mockResolvedValue({ id: projectId });

    const conflict = new Prisma.PrismaClientKnownRequestError(
      'Transaction serialization conflict',
      {
        code: 'P2034',
        clientVersion: 'test',
      },
    );

    prisma.$transaction.mockRejectedValue(conflict);

    await expect(
      service.pasteCode(userId, projectId, {
        path: 'src/retry.ts',
        content: 'console.log("Failure");',
      }),
    ).rejects.toBe(conflict);

    expect(prisma.$transaction).toHaveBeenCalledTimes(3);
    expect(prisma.projectFile.upsert).not.toHaveBeenCalled();
  });

  it('does not retry non-serialization transaction errors', async () => {
    prisma.project.findFirst.mockResolvedValue({ id: projectId });

    const error = new Error('Database connection failed');

    prisma.$transaction.mockRejectedValue(error);

    await expect(
      service.pasteCode(userId, projectId, {
        path: 'src/retry.ts',
        content: 'console.log("Failure");',
      }),
    ).rejects.toBe(error);

    expect(prisma.$transaction).toHaveBeenCalledOnce();
    expect(prisma.projectFile.upsert).not.toHaveBeenCalled();
  });
});
