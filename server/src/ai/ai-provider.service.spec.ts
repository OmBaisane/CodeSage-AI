import {
  InternalServerErrorException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AiProviderService } from './ai-provider.service.js';

describe('AiProviderService', () => {
  let service: AiProviderService;

  const configService = {
    getOrThrow: vi.fn((key: string) => {
      const values: Record<string, string> = {
        GROQ_API_KEY: 'test-api-key',
        GROQ_MODEL: 'openai/gpt-oss-120b',
      };

      return values[key];
    }),
    get: vi.fn((key: string, fallback: number) => fallback),
  };

  beforeEach(() => {
    vi.clearAllMocks();

    service = new AiProviderService(configService as unknown as ConfigService);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('returns completion content from Groq', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          choices: [
            {
              message: {
                content: '{"summary":"Review completed","findings":[]}',
              },
            },
          ],
        }),
        { status: 200 },
      ),
    );

    vi.stubGlobal('fetch', fetchMock);

    await expect(
      service.generateCompletion('System prompt', 'User prompt'),
    ).resolves.toBe('{"summary":"Review completed","findings":[]}');

    expect(fetchMock).toHaveBeenCalledOnce();

    expect(fetchMock).toHaveBeenCalledWith(
      'https://api.groq.com/openai/v1/chat/completions',
      expect.objectContaining({
        method: 'POST',
        headers: expect.objectContaining({
          Authorization: 'Bearer test-api-key',
        }),
      }),
    );
  });

  it('rejects empty AI responses', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            choices: [{ message: { content: '' } }],
          }),
          { status: 200 },
        ),
      ),
    );

    await expect(service.generateCompletion('System', 'User')).rejects.toThrow(
      InternalServerErrorException,
    );
  });

  it('rejects invalid API requests without retrying', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          error: { message: 'Invalid request' },
        }),
        { status: 400 },
      ),
    );

    vi.stubGlobal('fetch', fetchMock);

    await expect(service.generateCompletion('System', 'User')).rejects.toThrow(
      InternalServerErrorException,
    );

    expect(fetchMock).toHaveBeenCalledOnce();
  });

  it('retries when Groq returns a rate limit response', async () => {
    configService.get.mockImplementation((key, fallback) => {
      if (key === 'AI_MAX_RETRIES') return 1;
      return fallback;
    });

    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            error: { message: 'Rate limit reached' },
          }),
          { status: 429 },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            choices: [
              {
                message: {
                  content: 'Review completed',
                },
              },
            ],
          }),
          { status: 200 },
        ),
      );

    vi.stubGlobal('fetch', fetchMock);

    await expect(service.generateCompletion('System', 'User')).resolves.toBe(
      'Review completed',
    );

    expect(fetchMock).toHaveBeenCalledTimes(2);
  }, 15000);

  it('handles provider connection failures', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockRejectedValue(new Error('Network unavailable')),
    );

    configService.get.mockImplementation((key, fallback) => {
      if (key === 'AI_MAX_RETRIES') return 0;
      return fallback;
    });

    await expect(service.generateCompletion('System', 'User')).rejects.toThrow(
      ServiceUnavailableException,
    );
  });
});

