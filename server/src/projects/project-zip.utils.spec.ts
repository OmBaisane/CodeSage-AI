import { describe, expect, it } from 'vitest';
import { ZipFile } from 'yazl';
import { extractProjectZip } from './project-zip.utils.js';
import { MAX_FILE_SIZE, MAX_ZIP_SIZE } from './project-files.utils.js';

function createZip(
  files: Array<{
    path: string;
    content?: string | Buffer;
    isDirectory?: boolean;
  }>,
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    const zipFile = new ZipFile();

    zipFile.outputStream.on('data', (chunk: Buffer) => {
      chunks.push(chunk);
    });

    zipFile.outputStream.on('end', () => {
      resolve(Buffer.concat(chunks));
    });

    zipFile.outputStream.on('error', reject);

    try {
      for (const file of files) {
        if (file.isDirectory) {
          zipFile.addEmptyDirectory(file.path);
          continue;
        }

        const content = Buffer.isBuffer(file.content)
          ? file.content
          : Buffer.from(file.content ?? '', 'utf8');

        zipFile.addBuffer(content, file.path);
      }

      zipFile.end();
    } catch (error) {
      reject(error);
    }
  });
}

describe('Project ZIP utilities', () => {
  it('extracts supported text files', async () => {
    const zip = await createZip([
      {
        path: 'src/app.ts',
        content: 'console.log("Hello");',
      },
      {
        path: 'README.md',
        content: '# Project',
      },
    ]);

    const files = await extractProjectZip(zip);

    expect(files).toHaveLength(2);
    expect(files.map((file) => file.path)).toContain('src/app.ts');
    expect(files.map((file) => file.path)).toContain('README.md');
  });

  it('calculates file metadata', async () => {
    const zip = await createZip([
      {
        path: 'main.py',
        content: 'print("Hello")',
      },
    ]);

    const files = await extractProjectZip(zip);

    expect(files[0].language).toBe('python');
    expect(files[0].sizeBytes).toBe(14);
    expect(files[0].contentHash).toMatch(/^[a-f0-9]{64}$/);
  });

  it('rejects invalid ZIP archives', async () => {
    await expect(
      extractProjectZip(Buffer.from('not a zip archive')),
    ).rejects.toThrow();
  });

  it('returns an empty array for empty ZIP archives', async () => {
    const zip = await createZip([]);

    const files = await extractProjectZip(zip);

    expect(files).toEqual([]);
  });

  it('rejects ZIP archives exceeding the maximum archive size', async () => {
    const oversizedZip = Buffer.alloc(MAX_ZIP_SIZE + 1);

    await expect(extractProjectZip(oversizedZip)).rejects.toThrow(
      'ZIP file must be between 1 byte and 10 MB.',
    );
  });

  it('rejects unsupported file extensions', async () => {
    const zip = await createZip([
      {
        path: 'malware.exe',
        content: 'not allowed',
      },
    ]);

    await expect(extractProjectZip(zip)).rejects.toThrow();
  });

  it('rejects a directory nested inside an existing file path', async () => {
    const zip = await createZip([
      {
        path: 'config.ts',
        content: 'export const config = true;',
      },
      {
        path: 'config.ts/backup',
        isDirectory: true,
      },
    ]);

    await expect(extractProjectZip(zip)).rejects.toThrow(
      'ZIP contains conflicting file and directory paths.',
    );
  });

  it('accepts valid directory entries containing files', async () => {
    const zip = await createZip([
      {
        path: 'src',
        isDirectory: true,
      },
      {
        path: 'src/app.ts',
        content: 'console.log("Hello");',
      },
    ]);

    const files = await extractProjectZip(zip);

    expect(files).toHaveLength(1);
    expect(files[0].path).toBe('src/app.ts');
  });

  it('rejects entries exceeding the maximum file size', async () => {
    const zip = await createZip([
      {
        path: 'large.ts',
        content: Buffer.alloc(MAX_FILE_SIZE + 1, 0x61),
      },
    ]);

    await expect(extractProjectZip(zip)).rejects.toThrow();
  });

  it('rejects entries with an excessive compression ratio', async () => {
    const zip = await createZip([
      {
        path: 'compressed.ts',
        content: Buffer.alloc(200_000, 0x61),
      },
    ]);

    await expect(extractProjectZip(zip)).rejects.toThrow(
      'ZIP compression ratio exceeds the allowed limit.',
    );
  });

  it('rejects invalid UTF-8 content', async () => {
    const zip = await createZip([
      {
        path: 'invalid.ts',
        content: Buffer.from([0xff, 0xfe, 0xfd]),
      },
    ]);

    await expect(extractProjectZip(zip)).rejects.toThrow();
  });

  it('rejects binary content containing null bytes', async () => {
    const zip = await createZip([
      {
        path: 'binary.ts',
        content: Buffer.from('hello\0world', 'utf8'),
      },
    ]);

    await expect(extractProjectZip(zip)).rejects.toThrow();
  });

  it('accepts valid Unicode text', async () => {
    const zip = await createZip([
      {
        path: 'src/app.ts',
        content: 'const message = "नमस्ते";',
      },
    ]);

    const files = await extractProjectZip(zip);

    expect(files[0].content).toBe('const message = "नमस्ते";');
  });
});
