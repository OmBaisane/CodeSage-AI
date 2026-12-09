import { describe, expect, it } from 'vitest';
import {
  calculateContentHash,
  detectLanguage,
  getFileSize,
  normalizeFilePath,
  validateFileContent,
} from './project-files.utils.js';

describe('Project file utilities', () => {
  describe('normalizeFilePath', () => {
    it('normalizes Windows paths', () => {
      expect(normalizeFilePath('src\\app.ts')).toBe('src/app.ts');
    });

    it('rejects path traversal', () => {
      expect(() => normalizeFilePath('../secret.ts')).toThrow();
    });

    it('rejects absolute paths', () => {
      expect(() => normalizeFilePath('/secret.ts')).toThrow();
    });

    it('rejects Windows drive paths', () => {
      expect(() => normalizeFilePath('C:\\secret.ts')).toThrow();
    });

    it('rejects empty path segments', () => {
      expect(() => normalizeFilePath('src//app.ts')).toThrow();
    });
  });

  describe('detectLanguage', () => {
    it('detects TypeScript files', () => {
      expect(detectLanguage('src/app.ts')).toBe('typescript');
    });

    it('detects Python files', () => {
      expect(detectLanguage('main.py')).toBe('python');
    });

    it('rejects unsupported extensions', () => {
      expect(() => detectLanguage('malware.exe')).toThrow();
    });
  });

  describe('file content validation', () => {
    it('calculates UTF-8 file size', () => {
      expect(getFileSize('hello')).toBe(5);
    });

    it('validates non-empty content', () => {
      expect(validateFileContent('console.log("Hello")')).toBe(20);
    });

    it('rejects empty content', () => {
      expect(() => validateFileContent('')).toThrow();
    });

    it('rejects binary content', () => {
      expect(() => validateFileContent('hello\0world')).toThrow();
    });
  });

  describe('calculateContentHash', () => {
    it('generates a SHA-256 hash', () => {
      const hash = calculateContentHash('hello');

      expect(hash).toMatch(/^[a-f0-9]{64}$/);
    });

    it('generates consistent hashes', () => {
      expect(calculateContentHash('hello')).toBe(calculateContentHash('hello'));
    });

    it('generates different hashes for different content', () => {
      expect(calculateContentHash('hello')).not.toBe(
        calculateContentHash('world'),
      );
    });
  });
});
