import { BadRequestException } from '@nestjs/common';
import yauzl from 'yauzl';
import {
  MAX_FILE_SIZE,
  MAX_PROJECT_FILES,
  MAX_PROJECT_SIZE,
  MAX_ZIP_SIZE,
  normalizeFilePath,
  validateFileContent,
  detectLanguage,
  calculateContentHash,
} from './project-files.utils.js';

export interface ExtractedProjectFile {
  path: string;
  content: string;
  language: string;
  sizeBytes: number;
  contentHash: string;
}

const MAX_ZIP_ENTRIES = MAX_PROJECT_FILES * 2;
const MAX_COMPRESSION_RATIO = 100;

export async function extractProjectZip(
  buffer: Buffer,
): Promise<ExtractedProjectFile[]> {
  if (!buffer.length || buffer.length > MAX_ZIP_SIZE) {
    throw new BadRequestException('ZIP file must be between 1 byte and 10 MB.');
  }

  return new Promise((resolve, reject) => {
    yauzl.fromBuffer(
      buffer,
      {
        lazyEntries: true,
        autoClose: true,
        decodeStrings: true,
        validateEntrySizes: true,
      },
      (error, zipFile) => {
        if (error || !zipFile) {
          reject(new BadRequestException('Invalid or corrupted ZIP archive.'));
          return;
        }

        const files: ExtractedProjectFile[] = [];
        const paths = new Set<string>();
        const filePaths = new Set<string>();

        let entryCount = 0;
        let totalSize = 0;
        let settled = false;

        const fail = (message: string) => {
          if (settled) return;

          settled = true;
          zipFile.close();
          reject(new BadRequestException(message));
        };

        const finish = () => {
          if (settled) return;

          settled = true;
          resolve(files);
        };

        zipFile.on('error', () => {
          fail('Unable to read ZIP archive.');
        });

        zipFile.on('entry', (entry) => {
          if (settled) return;

          entryCount += 1;

          if (entryCount > MAX_ZIP_ENTRIES) {
            fail('ZIP archive contains too many entries.');
            return;
          }

          const isDirectory = entry.fileName.endsWith('/');
          const rawPath = isDirectory
            ? entry.fileName.slice(0, -1)
            : entry.fileName;

          let entryPath: string;

          try {
            entryPath = normalizeFilePath(rawPath);
          } catch {
            fail('ZIP contains an invalid file path.');
            return;
          }

          if (paths.has(entryPath)) {
            fail('ZIP contains duplicate or conflicting paths.');
            return;
          }

          if (isDirectory) {
            const hasFileAncestor = Array.from(filePaths).some(
              (filePath) =>
                entryPath === filePath || entryPath.startsWith(`${filePath}/`),
            );

            if (hasFileAncestor) {
              fail('ZIP contains conflicting file and directory paths.');
              return;
            }

            paths.add(entryPath);
            zipFile.readEntry();
            return;
          }

          let language: string;

          try {
            language = detectLanguage(entryPath);
          } catch {
            fail('ZIP contains an unsupported file type.');
            return;
          }

          const hasConflictingFile = Array.from(filePaths).some(
            (filePath) =>
              filePath.startsWith(`${entryPath}/`) ||
              entryPath.startsWith(`${filePath}/`),
          );

          const hasNestedEntry = Array.from(paths).some((existingPath) =>
            existingPath.startsWith(`${entryPath}/`),
          );

          if (hasConflictingFile || hasNestedEntry) {
            fail('ZIP contains conflicting file and directory paths.');
            return;
          }

          if (files.length >= MAX_PROJECT_FILES) {
            fail(`ZIP can contain at most ${MAX_PROJECT_FILES} files.`);
            return;
          }

          if (
            entry.uncompressedSize > MAX_FILE_SIZE ||
            entry.uncompressedSize < 1
          ) {
            fail('A ZIP file entry exceeds the allowed file size.');
            return;
          }

          if (
            entry.compressedSize === 0 ||
            entry.uncompressedSize / entry.compressedSize >
              MAX_COMPRESSION_RATIO
          ) {
            fail('ZIP compression ratio exceeds the allowed limit.');
            return;
          }

          if (totalSize + entry.uncompressedSize > MAX_PROJECT_SIZE) {
            fail('Total extracted project size cannot exceed 10 MB.');
            return;
          }

          const unixMode = (entry.externalFileAttributes >>> 16) & 0xffff;
          const fileType = unixMode & 0o170000;

          if (fileType === 0o120000) {
            fail('Symbolic links are not supported in ZIP archives.');
            return;
          }

          zipFile.openReadStream(entry, (streamError, stream) => {
            if (settled) return;

            if (streamError || !stream) {
              fail('Unable to extract a ZIP file entry.');
              return;
            }

            const chunks: Buffer[] = [];
            let receivedSize = 0;

            stream.on('data', (chunk: Buffer) => {
              receivedSize += chunk.length;

              if (
                receivedSize > MAX_FILE_SIZE ||
                receivedSize > entry.uncompressedSize ||
                totalSize + receivedSize > MAX_PROJECT_SIZE
              ) {
                stream.destroy(new Error('ZIP entry exceeded its size limit.'));
                fail('ZIP entry exceeded its allowed size.');
                return;
              }

              chunks.push(chunk);
            });

            stream.on('error', () => {
              fail('Unable to extract ZIP file content.');
            });

            stream.on('end', () => {
              if (settled) return;

              if (receivedSize !== entry.uncompressedSize) {
                fail('ZIP entry size validation failed.');
                return;
              }

              const contentBuffer = Buffer.concat(chunks);

              try {
                const content = new TextDecoder('utf-8', {
                  fatal: true,
                }).decode(contentBuffer);

                const sizeBytes = validateFileContent(content);

                if (sizeBytes !== receivedSize) {
                  fail('ZIP entry content validation failed.');
                  return;
                }

                files.push({
                  path: entryPath,
                  content,
                  language,
                  sizeBytes,
                  contentHash: calculateContentHash(content),
                });

                paths.add(entryPath);
                filePaths.add(entryPath);
                totalSize += sizeBytes;

                zipFile.readEntry();
              } catch {
                fail('ZIP contains invalid or unsupported text content.');
              }
            });
          });
        });

        zipFile.on('end', finish);
        zipFile.readEntry();
      },
    );
  });
}
