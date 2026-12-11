import { InternalServerErrorException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AiProviderService } from './ai-provider.service.js';
import { AiReviewService } from './ai-review.service.js';

describe('AiReviewService', () => {
  let service: AiReviewService;

  const aiProvider = {
    generateCompletion: vi.fn(),
  };

  const files = [
    {
      path: 'src/example.ts',
      content: 'const value = 10;',
      language: 'typescript',
    },
  ];

  const validResponse = {
    summary: 'The project looks good.',
    findings: [
      {
        category: 'SECURITY',
        severity: 'HIGH',
        title: 'Potential security issue',
        description: 'An actionable security issue was identified.',
        filePath: 'src/example.ts',
        startLine: 1,
        endLine: 1,
        evidence: 'const value = 10;',
        suggestion: 'Review the implementation.',
      },
    ],
  };

  beforeEach(() => {
    vi.clearAllMocks();

    service = new AiReviewService(aiProvider as unknown as AiProviderService);
  });

  it('parses a valid AI review response', async () => {
    aiProvider.generateCompletion.mockResolvedValue(
      JSON.stringify(validResponse),
    );

    await expect(service.analyzeFiles(files)).resolves.toEqual(validResponse);

    expect(aiProvider.generateCompletion).toHaveBeenCalledOnce();
  });

  it('parses JSON wrapped in markdown code fences', async () => {
    aiProvider.generateCompletion.mockResolvedValue(
      `\`\`\`json\n${JSON.stringify(validResponse)}\n\`\`\``,
    );

    await expect(service.analyzeFiles(files)).resolves.toEqual(validResponse);
  });

  it('rejects invalid JSON responses', async () => {
    aiProvider.generateCompletion.mockResolvedValue('This is not valid JSON');

    await expect(service.analyzeFiles(files)).rejects.toThrow(
      InternalServerErrorException,
    );
  });

  it('rejects responses that do not match the review schema', async () => {
    aiProvider.generateCompletion.mockResolvedValue(
      JSON.stringify({
        summary: 'Invalid review',
        findings: [
          {
            category: 'UNKNOWN',
            severity: 'EXTREME',
          },
        ],
      }),
    );

    await expect(service.analyzeFiles(files)).rejects.toThrow(
      InternalServerErrorException,
    );
  });

  it('propagates AI provider failures', async () => {
    aiProvider.generateCompletion.mockRejectedValue(
      new Error('AI provider unavailable'),
    );

    await expect(service.analyzeFiles(files)).rejects.toThrow(
      'AI provider unavailable',
    );
  });
});
