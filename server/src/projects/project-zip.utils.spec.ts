import { describe, expect, it } from 'vitest';
import { ZipFile } from 'yazl';
import { extractProjectZip } from './project-zip.utils.js';

function createZip(
  files: Array<{ path: string; content: string }>,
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

    for (const file of files) {
      zipFile.addBuffer(Buffer.from(file.content, 'utf8'), file.path);
    }

    zipFile.end();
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

  it('rejects unsupported file extensions', async () => {
    const zip = await createZip([
      {
        path: 'malware.exe',
        content: 'not allowed',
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
