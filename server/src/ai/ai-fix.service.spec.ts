import { InternalServerErrorException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AiProviderService } from './ai-provider.service.js';
import { AiFixService } from './ai-fix.service.js';

describe('AiFixService', () => {
  const aiProvider = { generateCompletion: vi.fn() };
  let service: AiFixService;

  const context = {
    filePath: 'src/example.ts',
    language: 'typescript',
    source: 'const value: any = 1;',
    title: 'Avoid any',
    description: 'The any type removes useful type checking.',
    severity: 'LOW',
    category: 'MAINTAINABILITY',
    evidence: 'const value: any = 1;',
    suggestion: 'Use a concrete type.',
    startLine: 1,
    endLine: 1,
  };

  const validResponse = {
    explanation: 'A concrete type preserves static checking.',
    impact: 'Type errors can be caught during development.',
    instructions: 'Replace any with number.',
    changeSummary: 'Changed the value annotation to number.',
    correctedContent: 'const value: number = 1;',
  };

  beforeEach(() => {
    vi.clearAllMocks();
    service = new AiFixService(aiProvider as unknown as AiProviderService);
  });

  it('parses a valid complete-file proposal', async () => {
    aiProvider.generateCompletion.mockResolvedValue(
      JSON.stringify(validResponse),
    );
    await expect(service.generateFix(context)).resolves.toEqual(validResponse);
    expect(aiProvider.generateCompletion).toHaveBeenCalledOnce();
  });

  it('accepts JSON wrapped in markdown fences', async () => {
    aiProvider.generateCompletion.mockResolvedValue(
      `\`\`\`json\n${JSON.stringify(validResponse)}\n\`\`\``,
    );
    await expect(service.generateFix(context)).resolves.toEqual(validResponse);
  });

  it('rejects malformed JSON', async () => {
    aiProvider.generateCompletion.mockResolvedValue('not json');
    await expect(service.generateFix(context)).rejects.toThrow(
      InternalServerErrorException,
    );
  });

  it('rejects incomplete proposal payloads', async () => {
    aiProvider.generateCompletion.mockResolvedValue(
      JSON.stringify({ explanation: 'Only an explanation.' }),
    );
    await expect(service.generateFix(context)).rejects.toThrow(
      InternalServerErrorException,
    );
  });

  it('propagates provider errors', async () => {
    aiProvider.generateCompletion.mockRejectedValue(
      new Error('Provider unavailable'),
    );
    await expect(service.generateFix(context)).rejects.toThrow(
      'Provider unavailable',
    );
  });
});
