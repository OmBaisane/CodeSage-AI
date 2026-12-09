import { createHash } from 'node:crypto';
import path from 'node:path';

export const MAX_FILE_SIZE = 1_000_000;
export const MAX_PROJECT_FILES = 100;
export const MAX_PROJECT_SIZE = 10_000_000;
export const MAX_ZIP_SIZE = 10_000_000;

const LANGUAGE_BY_EXTENSION: Record<string, string> = {
  '.ts': 'typescript',
  '.tsx': 'typescript',
  '.js': 'javascript',
  '.jsx': 'javascript',
  '.mjs': 'javascript',
  '.cjs': 'javascript',
  '.json': 'json',
  '.html': 'html',
  '.css': 'css',
  '.scss': 'scss',
  '.md': 'markdown',
  '.mdx': 'mdx',
  '.py': 'python',
  '.java': 'java',
  '.go': 'go',
  '.rs': 'rust',
  '.c': 'c',
  '.h': 'c',
  '.cpp': 'cpp',
  '.hpp': 'cpp',
  '.cs': 'csharp',
  '.php': 'php',
  '.rb': 'ruby',
  '.swift': 'swift',
  '.kt': 'kotlin',
  '.kts': 'kotlin',
  '.sql': 'sql',
  '.sh': 'shell',
  '.yaml': 'yaml',
  '.yml': 'yaml',
  '.toml': 'toml',
  '.xml': 'xml',
  '.vue': 'vue',
  '.svelte': 'svelte',
  '.dart': 'dart',
  '.txt': 'text',
};

export function normalizeFilePath(filePath: string): string {
  const normalized = filePath.replace(/\\/g, '/');

  if (
    !normalized ||
    normalized.length > 500 ||
    normalized.includes('\0') ||
    normalized.startsWith('/') ||
    /^[a-zA-Z]:/.test(normalized)
  ) {
    throw new Error('Invalid file path.');
  }

  const segments = normalized.split('/');

  if (
    segments.some((segment) => !segment || segment === '.' || segment === '..')
  ) {
    throw new Error('Invalid file path.');
  }

  return segments.join('/');
}

export function validateFileExtension(filePath: string): string {
  const extension = path.posix.extname(filePath).toLowerCase();
  const language = LANGUAGE_BY_EXTENSION[extension];

  if (!language) {
    throw new Error('Unsupported file type.');
  }

  return language;
}

export function getFileSize(content: string): number {
  return Buffer.byteLength(content, 'utf8');
}

export function validateFileContent(content: string): number {
  const size = getFileSize(content);

  if (size === 0 || size > MAX_FILE_SIZE) {
    throw new Error('File size must be between 1 byte and 1 MB.');
  }

  if (content.includes('\0')) {
    throw new Error('Binary files are not supported.');
  }

  return size;
}

export function calculateContentHash(content: string): string {
  return createHash('sha256').update(content, 'utf8').digest('hex');
}

export function detectLanguage(filePath: string): string {
  return validateFileExtension(filePath);
}
